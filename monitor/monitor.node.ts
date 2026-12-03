namespace $ {

	export class $bog_bazabench_monitor extends $bog_bazabench_scenario {

		hosts() {
			return this.num( 'hosts', 10 )
		}

		agents() {
			return this.num( 'agents', 10 )
		}

		ticks() {
			return this.num( 'ticks', 10 )
		}

		interval() {
			return this.num( 'interval', 1000 )
		}

		layout() {
			return this.arg( 'layout', 'shared' ) as 'shared' | 'agent' | 'host'
		}

		tags() {
			return { layout: this.layout() }
		}

		total() {
			return this.hosts() * this.agents()
		}

		Dashboard() {
			return this.Client( 0 )
		}

		Host( index: number ) {
			return this.Node( index + 1 )
		}

		host_list() {
			return Array.from( { length: this.hosts() }, ( _, index )=> this.Host( index ) )
		}

		@ $mol_action
		join() {

			const { board } = this.Dashboard().call({ cmd: 'monitor_board' }) as { board: string }
			$mol_wire_race( ... this.host_list().map( host => ()=> host.wait({ cmd: 'monitor_ready', board }, 30000, 20 ) ) )

			const fresh = { cmd: 'monitor_fresh', board, agents: this.total(), tick: 0 }
			this.Dashboard().call( fresh )

			const joined = $mol_wire_race( ... this.host_list().map( ( host, index )=> ()=> host.call({
				cmd: 'monitor_join', board, host: `h${ index }`, agents: this.agents(), layout: this.layout(),
			}) as $bog_bazabench_client_saved ) )

			const seen = this.Dashboard().wait( fresh, 120000, 50 )
			const started = Math.min( ... joined.map( saved => saved.started ) )

			this.report( 'join', {
				agents: this.total(),
				write: $bog_bazabench_stats( joined.map( saved => saved.saved - saved.started ) ),
				discover: seen - started,
			} )
			return board
		}

		@ $mol_action
		tick( board: string, tick: number ) {

			const fresh = { cmd: 'monitor_fresh', board, agents: this.total(), tick }
			this.Dashboard().call( fresh )

			const written = $mol_wire_race( ... this.host_list().map( host => ()=> host.call({ cmd: 'monitor_tick', board, tick }) as $bog_bazabench_client_saved ) )
			const seen = this.Dashboard().wait( fresh, 120000, 20 )

			const started = Math.min( ... written.map( saved => saved.started ) )
			const lag = seen - started
			this.report( 'tick', { tick, write: $bog_bazabench_stats( written.map( saved => saved.saved - saved.started ) ), lag } )

			const rest = this.interval() - ( $mol_wire_sync( Date ).now() - started )
			if( rest > 0 ) this.$.$mol_wait_timeout( rest )
			return lag
		}

		@ $mol_action
		run() {

			this.Dashboard().ready()
			$mol_wire_race( ... this.host_list().map( host => ()=> host.ready( 60000 ) ) )

			const board = this.join()
			const lags = Array.from( { length: this.ticks() }, ( _, tick )=> this.tick( board, tick + 1 ) )
			const lag = $bog_bazabench_stats( lags )

			this.report( 'summary', {
				hosts: this.hosts(),
				agents: this.total(),
				masters: this.masters().length,
				interval: this.interval(),
				lag,
				keeps_up: ( lag.p95 ?? Infinity ) < this.interval(),
			} )

		}

	}

}

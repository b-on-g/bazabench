namespace $ {

	export class $bog_bazabench_failover extends $bog_bazabench_scenario {

		readers() {
			return this.num( 'readers', 3 )
		}

		writes() {
			return this.num( 'writes', 20 )
		}

		interval() {
			return this.num( 'interval', 100 )
		}

		port() {
			return this.num( 'port', 9100 )
		}

		@ $mol_mem
		Stand() {
			$mol_wire_solid()
			return new $bog_bazabench_stand( 3, this.port(), process.cwd() )
		}

		masters() {
			return [ 0, 1, 2 ].map( index => `http://127.0.0.1:${ this.port() + index }/` ) as readonly string[]
		}

		pinned() {
			return this.readers() + 1
		}

		rejoiner() {
			return this.readers() + 2
		}

		master_of( index: number ) {
			if( index === 0 ) return this.masters()[ 2 ]
			if( index === this.rejoiner() ) return this.masters()[ 0 ]
			return this.masters()[ 1 ]
		}

		fallback( index: number ) {
			if( index >= this.pinned() ) return []
			return this.masters().filter( master => master !== this.master_of( index ) )
		}

		reader_list() {
			return Array.from( { length: this.readers() }, ( _, index )=> this.Client( index + 1 ) )
		}

		@ $mol_action
		down( index: number ) {
			const downed = $mol_wire_sync( Date ).now()
			this.Stand().down( index )
			while( this.Stand().alive( index ) ) this.$.$mol_wait_timeout( 20 )
			return downed
		}

		@ $mol_action
		up( index: number ) {
			this.Stand().up( index )
			this.$.$mol_wait_timeout( 1000 )
		}

		@ $mol_action
		burst( land: string, from: number, count: number ) {
			const written = Array.from( { length: count }, ( _, offset )=> {
				const index = from + offset
				const saved = this.Client( 0 ).call({ cmd: 'write', land, key: `v${ index }`, value: String( index ) }) as $bog_bazabench_client_saved
				this.$.$mol_wait_timeout( this.interval() )
				return saved
			} )
			return { first: written[ 0 ].started, last: written.at( -1 )!.started }
		}

		@ $mol_action
		seen( client: $bog_bazabench_client_remote, wait: $bog_bazabench_command, limit: number ) {
			try {
				return client.wait( wait, limit, 20 )
			} catch( error ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				return null
			}
		}

		@ $mol_action
		arm( client: $bog_bazabench_client_remote, ... waits: $bog_bazabench_command[] ) {
			for( const wait of waits ) client.call( wait )
		}

		@ $mol_action
		outage( phase: string, land: string, master: number, from: number, readers: readonly $bog_bazabench_client_remote[] ) {

			const count = this.writes()
			const first = { cmd: 'failover_has', land, count: from + 1 }
			const all = { cmd: 'failover_has', land, count: from + count }
			$mol_wire_race( ... readers.map( reader => ()=> this.arm( reader, first, all ) ) )

			const downed = this.down( master )
			const burst = this.burst( land, from, count )

			const switched = $mol_wire_race( ... readers.map( reader => ()=> this.seen( reader, first, 60000 ) ) )
			const completed = $mol_wire_race( ... readers.map( reader => ()=> this.seen( reader, all, 60000 ) ) )

			this.report( phase, {
				master: `m${ master }`,
				writes: count,
				switch: $bog_bazabench_stats( switched.filter( $mol_guard_defined ).map( stamp => stamp - downed ) ),
				complete: $bog_bazabench_stats( completed.filter( $mol_guard_defined ).map( stamp => Math.max( 0, stamp - burst.last ) ) ),
				lost: completed.filter( stamp => stamp === null ).length,
			} )
			return from + count
		}

		@ $mol_action
		baseline() {
			const land = this.Client( 0 ).call({ cmd: 'make' }) as string
			this.burst( land, 0, 1 )
			const seen = $mol_wire_race( ... this.reader_list().map( reader => ()=> this.seen( reader, { cmd: 'failover_has', land, count: 1 }, 30000 ) ) )
			this.report( 'baseline', { ok: seen.every( $mol_guard_defined ) } )
			return land
		}

		@ $mol_action
		run() {

			this.Stand()
			this.$.$mol_wait_timeout( 8000 )

			$mol_wire_race( ... [ this.Client( 0 ), ... this.reader_list() ].map( client => ()=> client.ready( 60000 ) ) )

			const land = this.baseline()

			const peer = this.outage( 'peer_down', land, 1, 1, this.reader_list() )
			this.up( 1 )

			this.Client( this.pinned() ).ready( 60000 )
			const root = this.outage( 'root_down', land, 0, peer, [ ... this.reader_list(), this.Client( this.pinned() ) ] )
			this.up( 0 )

			const rejoiner = this.Client( this.rejoiner() )
			rejoiner.ready( 60000 )
			const started = $mol_wire_sync( Date ).now()
			const rejoined = this.seen( rejoiner, { cmd: 'failover_has', land, count: root }, 20000 )
			this.report( 'rejoin', { master: 'm0', values: root, limit: 20000, ms: rejoined === null ? null : rejoined - started, lost: rejoined === null } )

			this.Stand().destructor()

		}

	}

}

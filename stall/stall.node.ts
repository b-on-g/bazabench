namespace $ {

	export class $bog_bazabench_stall extends $bog_bazabench_scenario {

		rounds() {
			return this.num( 'rounds', 6 )
		}

		clients() {
			return this.num( 'clients', 6 )
		}

		port() {
			return this.num( 'port', 9100 )
		}

		masters() {
			return [ 0, 1, 2 ].map( index => `http://127.0.0.1:${ this.port() + index }/` ) as readonly string[]
		}

		kind() {
			return 'node' as const
		}

		@ $mol_mem_key
		Stand( round: number ) {
			$mol_wire_solid()
			return new $bog_bazabench_stand( 3, this.port(), process.cwd() )
		}

		@ $mol_mem_key
		Slot( round: number ) {
			return $bog_bazabench_slot.make({
				masters: ()=> this.masters(),
				clients: ()=> this.clients(),
				slots: ()=> this.clients(),
				kind: ()=> 'node',
				Journal: ()=> this.Journal(),
			})
		}

		@ $mol_mem_key
		Delivery( round: number ) {
			return $bog_bazabench_delivery.make({
				master_of: ( index: number )=> this.masters()[ index ? 2 : 1 ],
				rounds: ()=> 3,
				kind: ()=> 'node',
				Journal: ()=> this.Journal(),
			})
		}

		attempt( task: ()=> void ) {
			try {
				task()
				return 'ok'
			} catch( error: any ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				return String( error?.message ?? error )
			}
		}

		@ $mol_action
		quiet( clients: readonly $bog_bazabench_client_remote[] ) {
			const alive = clients.filter( client => $mol_wire_probe( ()=> ( client as $bog_bazabench_client_remote_node ).kid() )?.alive() )
			$mol_wire_race( ... alive.map( client => ()=> client.stop() ) )
		}

		@ $mol_action
		bury( stand: $bog_bazabench_stand ) {
			stand.destructor()
			while( stand.kids.some( ( _, index )=> stand.alive( index ) ) ) this.$.$mol_wait_timeout( 50 )
		}

		@ $mol_action
		round( round: number ) {

			const stand = this.Stand( round )
			this.$.$mol_wait_timeout( 8000 )

			const slot = this.attempt( ()=> this.Slot( round ).run() )
			this.quiet([ this.Slot( round ).Arbiter(), ... this.Slot( round ).client_list() ])

			const delivery = this.attempt( ()=> this.Delivery( round ).run() )
			this.quiet([ this.Delivery( round ).Client( 0 ), this.Delivery( round ).Client( 1 ) ])

			this.bury( stand )

			const unanswered = $bog_bazabench_stall_faces( stand.log() )
			this.report( 'round', { round, slot, delivery, unanswered } )
			return { broken: delivery !== 'ok', stalled: unanswered.length > 0 }
		}

		@ $mol_action
		run() {
			const rounds = Array.from( { length: this.rounds() }, ( _, round )=> this.round( round ) )
			this.report( 'summary', {
				rounds: this.rounds(),
				clients: this.clients(),
				broken: rounds.filter( round => round.broken ).length,
				stalled: rounds.filter( round => round.stalled ).length,
				both: rounds.filter( round => round.broken && round.stalled ).length,
			} )
		}

	}

}

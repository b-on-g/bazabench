namespace $ {

	export class $bog_bazabench_delivery extends $bog_bazabench_scenario {

		rounds() {
			return this.num( 'rounds', 20 )
		}

		master_of( index: number ) {
			return index ? this.arg( 'to' ) : this.arg( 'from' )
		}

		@ $mol_action
		round( land: string, round: number ) {

			const watch = { cmd: 'watch', land, key: 'value', value: String( round ) }
			this.Client( 1 ).call( watch )

			const written = this.Client( 0 ).call({ ... watch, cmd: 'write' }) as $bog_bazabench_client_saved
			const delivery = this.Client( 1 ).wait( watch ) - written.started

			this.report( 'round', { round, from: this.master_of( 0 ), to: this.master_of( 1 ), write: written.saved - written.started, delivery } )
			return delivery
		}

		@ $mol_action
		run() {

			this.Client( 0 ).ready()
			this.Client( 1 ).ready()

			const land = this.Client( 0 ).call({ cmd: 'make' }) as string
			const times = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) ).slice( 1 )

			this.report( 'summary', { from: this.master_of( 0 ), to: this.master_of( 1 ), ... $bog_bazabench_stats( times ) } )

		}

	}

}

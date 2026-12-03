namespace $ {

	export function $bog_bazabench_report( line: object ) {
		process.stdout.write( JSON.stringify( line ) + '\n' )
	}

	export class $bog_bazabench_delivery extends $mol_object {

		from() {
			return ''
		}

		to() {
			return ''
		}

		rounds() {
			return 20
		}

		@ $mol_mem
		Writer() {
			return $bog_bazabench_client_proc.make({ master: ()=> this.from(), port: ()=> 9200 })
		}

		@ $mol_mem
		Reader() {
			return $bog_bazabench_client_proc.make({ master: ()=> this.to(), port: ()=> 9201 })
		}

		@ $mol_action
		round( land: string, round: number ) {

			const value = String( round )
			this.Reader().watch( land, 'value', value )

			const written = this.Writer().write( land, 'value', value )
			const delivery = this.Reader().wait( land, 'value', value ) - written.started

			$bog_bazabench_report({ scenario: 'delivery', round, from: this.from(), to: this.to(), write: written.saved - written.started, delivery })
			return delivery
		}

		@ $mol_action
		run() {

			this.Writer().ready()
			this.Reader().ready()

			const land = this.Writer().make()
			const times = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) ).slice( 1 ).sort( ( a, b )=> a - b )

			const at = ( share: number )=> times[ Math.min( times.length - 1, Math.floor( times.length * share ) ) ]
			$bog_bazabench_report({ scenario: 'delivery', from: this.from(), to: this.to(), rounds: this.rounds(), median: at( .5 ), p95: at( .95 ), max: at( 1 ) })

		}

	}

}

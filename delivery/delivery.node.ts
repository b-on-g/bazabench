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

		kind() {
			return 'node' as 'node' | 'browser'
		}

		Client( master: string, index: number ) {
			const Client = this.kind() === 'browser' ? $bog_bazabench_client_remote_browser : $bog_bazabench_client_remote_node
			return Client.make({ master: ()=> master, index: ()=> index })
		}

		@ $mol_mem
		Writer() {
			return this.Client( this.from(), 0 )
		}

		@ $mol_mem
		Reader() {
			return this.Client( this.to(), 1 )
		}

		@ $mol_action
		round( land: string, round: number ) {

			const value = String( round )
			this.Reader().watch( land, 'value', value )

			const written = this.Writer().write( land, 'value', value )
			const delivery = this.Reader().wait( land, 'value', value ) - written.started

			$bog_bazabench_report({ scenario: 'delivery', client: this.kind(), round, from: this.from(), to: this.to(), write: written.saved - written.started, delivery })
			return delivery
		}

		@ $mol_action
		run() {

			this.Writer().ready()
			this.Reader().ready()

			const land = this.Writer().make()
			const times = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) ).slice( 1 ).sort( ( a, b )=> a - b )

			const at = ( share: number )=> times[ Math.min( times.length - 1, Math.floor( times.length * share ) ) ]
			$bog_bazabench_report({ scenario: 'delivery', client: this.kind(), from: this.from(), to: this.to(), rounds: this.rounds(), median: at( .5 ), p95: at( .95 ), max: at( 1 ) })

		}

	}

}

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

		kind(): $bog_bazabench_client_kind {
			return 'node'
		}

		@ $mol_mem
		Writer() {
			return $bog_bazabench_client_remote_make( this.kind(), this.from(), 0 )
		}

		@ $mol_mem
		Reader() {
			return $bog_bazabench_client_remote_make( this.kind(), this.to(), 1 )
		}

		@ $mol_action
		round( land: string, round: number ) {

			const watch = { cmd: 'watch', land, key: 'value', value: String( round ) }
			this.Reader().call( watch )

			const written = this.Writer().call({ ... watch, cmd: 'write' }) as $bog_bazabench_client_saved
			const delivery = this.Reader().wait( watch ) - written.started

			$bog_bazabench_report({ scenario: 'delivery', client: this.kind(), round, from: this.from(), to: this.to(), write: written.saved - written.started, delivery })
			return delivery
		}

		@ $mol_action
		run() {

			this.Writer().ready()
			this.Reader().ready()

			const land = this.Writer().call({ cmd: 'make' }) as string
			const times = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) ).slice( 1 )

			$bog_bazabench_report({ scenario: 'delivery', client: this.kind(), from: this.from(), to: this.to(), ... $bog_bazabench_stats( times ) })

		}

	}

}

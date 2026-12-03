namespace $ {

	export function $bog_bazabench_report( line: object ) {
		process.stdout.write( JSON.stringify( line ) + '\n' )
	}

	export class $bog_bazabench_scenario extends $mol_object {

		arg( name: string, fallback?: string ) {
			return this.$.$mol_state_arg.value( name ) ?? fallback ?? $mol_fail( new Error( `Нужен ${ name }=…` ) )
		}

		num( name: string, fallback: number ) {
			return Number( this.arg( name, String( fallback ) ) )
		}

		masters() {
			return this.arg( 'masters' ).split( ',' ) as readonly string[]
		}

		kind() {
			return this.arg( 'client', 'node' ) as $bog_bazabench_client_kind
		}

		name() {
			return String( this.constructor ).replace( /^\$bog_bazabench_/, '' )
		}

		tags() {
			return {} as object
		}

		master_of( index: number ) {
			return this.masters()[ index % this.masters().length ]
		}

		fallback( index: number ) {
			return [] as readonly string[]
		}

		@ $mol_mem_key
		Client( index: number ) {
			return $bog_bazabench_client_remote_make( this.kind(), this.master_of( index ), index, this.fallback( index ) )
		}

		@ $mol_mem_key
		Node( index: number ) {
			return $bog_bazabench_client_remote_make( 'node', this.master_of( index ), index, this.fallback( index ) )
		}

		report( phase: string, line: object ) {
			$bog_bazabench_report({ scenario: this.name(), client: this.kind(), ... this.tags(), phase, ... line })
		}

		run(): void {
			$mol_fail( new Error( `${ this.name() } без run` ) )
		}

	}

}

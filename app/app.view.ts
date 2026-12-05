namespace $.$$ {

	export class $bog_bazabench_app extends $.$bog_bazabench_app {

		places() {
			const given = this.$.$mol_state_arg.value( 'reports' )
			return given ? [ given ] : [ 'bog/bazabench/reports/', '/bog/bazabench/reports/' ]
		}

		@ $mol_mem
		found() {
			for( const place of this.places() ) {
				try {
					return { place, list: this.$.$mol_fetch.json( place + 'index.json' ) as Record< string, unknown >[] }
				} catch( error ) {
					if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				}
			}
			return { place: '', list: [] as Record< string, unknown >[] }
		}

		reports() {
			return this.found().place
		}

		runs() {
			return [ ... this.found().list ].reverse()
		}

		@ $mol_mem
		spreads() {
			return Object.fromEntries( this.runs().map( run => [ String( run.file ), this.Sheet( String( run.file ) ) ] ) )
		}

		sheet_uri( file: string ) {
			return this.reports() + file
		}

		sheet_meta( file: string ) {
			return this.runs().find( run => run.file === file ) ?? {}
		}

	}

}

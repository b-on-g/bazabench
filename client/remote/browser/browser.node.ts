namespace $ {

	export class $bog_bazabench_client_remote_browser extends $bog_bazabench_client_remote {

		toString() {
			return `browser:${ this.index() }`
		}

		@ $mol_mem
		static server() {
			return new $bog_probe_static( process.cwd() )
		}

		@ $mol_mem
		static site() {
			return $mol_wire_sync( this.server() ).open()
		}

		@ $mol_mem
		probe() {
			const bin = $bog_probe_chrome_bin() || $mol_fail( new Error( 'Нет Chrome: задай CHROME_BIN' ) )
			const probe = new $bog_probe_browser( bin, this.dir( 'browser' ) )
			process.on( 'exit', ()=> probe.close() )
			return probe
		}

		@ $mol_mem
		page() {
			const probe = this.probe()
			$mol_wire_sync( probe ).open()
			const page = $bog_bazabench_client_remote_browser.site().uri( 'bog/bazabench/client/web/-/index.html' )
			const masters = encodeURIComponent( this.master() )
			$mol_wire_sync( probe ).open_page( `${ page }#!giper_baza_yard_masters=${ masters }`, `!!$?.$bog_bazabench_client_web`, 30000 )
			return probe
		}

		@ $mol_action
		call( body: Record< string, string > ) {
			const args = [ body.cmd, body.land, body.key, body.value ].map( arg => JSON.stringify( arg ?? '' ) ).join( ', ' )
			const script = `return $.$mol_wire_async( $.$bog_bazabench_client_web.Root( 0 ).Client() ).command( ${ args } )`
			return $mol_wire_sync( this.page() ).evaluate( script, 30000 )
		}

	}

}

namespace $ {

	export class $bog_bazabench_client_remote_browser extends $bog_bazabench_client_remote {

		toString() {
			return `browser:${ this.index() }`
		}

		@ $mol_mem
		static server() {
			$mol_wire_solid()
			return new $bog_probe_static( process.cwd() )
		}

		@ $mol_mem
		static site() {
			$mol_wire_solid()
			return $mol_wire_sync( this.server() ).open()
		}

		@ $mol_mem
		probe() {
			$mol_wire_solid()
			const bin = $bog_probe_chrome_bin() || $mol_fail( new Error( 'Нет Chrome: задай CHROME_BIN' ) )
			const probe = new $bog_probe_browser( bin, this.dir( 'browser' ) )
			process.on( 'exit', ()=> probe.close() )
			return probe
		}

		@ $mol_mem
		opened() {
			$mol_wire_solid()
			return $mol_wire_sync( this.probe() ).open()
		}

		uri() {
			const page = $bog_bazabench_client_remote_browser.site().uri( 'bog/bazabench/client/web/-/index.html' )
			return `${ page }#!giper_baza_yard_masters=${ encodeURIComponent( this.masters().join( ',' ) ) }`
		}

		@ $mol_mem
		page() {
			$mol_wire_solid()
			const probe = this.opened()
			if( !this.online() ) {
				$mol_wire_sync( probe ).open_page( 'about:blank', 'true', 30000 )
				return null
			}
			$mol_wire_sync( probe ).open_page( this.uri(), `!!$?.$bog_bazabench_client_web`, 30000 )
			return probe
		}

		@ $mol_action
		stop() {
			super.stop()
			this.page()
		}

		@ $mol_action
		call( command: $bog_bazabench_command ) {
			const page = this.page() ?? $mol_fail( new Error( `${ this } остановлен` ) )
			const script = `return $.$mol_wire_async( $.$bog_bazabench_client_web.Root( 0 ).Client() ).command( ${ JSON.stringify( command ) } )`
			return $mol_wire_sync( page ).evaluate( script, 30000 )
		}

	}

}

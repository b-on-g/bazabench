namespace $ {

	export class $bog_bazabench_client_remote_node extends $bog_bazabench_client_remote {

		port() {
			return 9200 + this.index()
		}

		toString() {
			return `node:${ this.port() }`
		}

		@ $mol_mem
		store() {
			$mol_wire_solid()
			return this.dir( 'node' )
		}

		@ $mol_mem
		kid() {

			$mol_wire_solid()
			if( !this.online() ) return null

			const args = [ process.argv[ 1 ], 'client', `port=${ this.port() }`, $bog_bazabench_topology_arg([ this.master() ]) ]

			return new $bog_bazabench_client_remote_node_kid( $node.child_process.spawn( process.execPath, args, {
				cwd: this.store(),
				env: { ... process.env, XDG_DATA_HOME: $node.path.join( this.store(), 'key' ) },
				stdio: [ 'pipe', 'ignore', 'inherit' ],
			} ) )
		}

		@ $mol_action
		stop() {
			const kid = this.kid()
			super.stop()
			this.kid()
			while( kid?.alive() ) this.$.$mol_wait_timeout( 20 )
		}

		@ $mol_action
		post( command: $bog_bazabench_command ) {
			const reply = this.$.$mol_fetch.json( `http://127.0.0.1:${ this.port() }/`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify( command ),
			} ) as { result: unknown }
			return reply.result
		}

		@ $mol_action
		call( command: $bog_bazabench_command ) {
			if( !this.kid() ) $mol_fail( new Error( `${ this } остановлен` ) )
			for( let attempt = 1; ; ++ attempt ) {
				try {
					return this.post( command )
				} catch( error: any ) {
					if( $mol_promise_like( error ) || attempt === 3 || !/fetch failed/.test( error?.message ) ) $mol_fail_hidden( error )
				}
			}
		}

	}

}

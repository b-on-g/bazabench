namespace $ {

	export class $bog_bazabench_client_remote_node extends $bog_bazabench_client_remote {

		port() {
			return 9200 + this.index()
		}

		toString() {
			return `node:${ this.port() }`
		}

		@ $mol_mem
		kid() {

			const dir = this.dir( 'node' )
			const args = [ process.argv[ 1 ], 'client', `port=${ this.port() }`, $bog_bazabench_topology_arg([ this.master() ]) ]

			return $node.child_process.spawn( process.execPath, args, {
				cwd: dir,
				env: { ... process.env, XDG_DATA_HOME: $node.path.join( dir, 'key' ) },
				stdio: [ 'pipe', 'ignore', 'inherit' ],
			} )
		}

		@ $mol_action
		call( command: $bog_bazabench_command ) {
			this.kid()
			const reply = this.$.$mol_fetch.json( `http://127.0.0.1:${ this.port() }/`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify( command ),
			} ) as { result: unknown }
			return reply.result
		}

	}

}

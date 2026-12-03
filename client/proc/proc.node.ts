namespace $ {

	export class $bog_bazabench_client_proc extends $mol_object {

		master() {
			return ''
		}

		port() {
			return 0
		}

		uri() {
			return `http://127.0.0.1:${ this.port() }/`
		}

		@ $mol_mem
		kid() {

			const dir = $node.path.resolve( '.bazabench', 'clients', String( this.port() ) )
			$node.fs.rmSync( dir, { recursive: true, force: true } )
			$node.fs.mkdirSync( $node.path.join( dir, 'key' ), { recursive: true } )

			const args = [ process.argv[ 1 ], 'client', `port=${ this.port() }`, $bog_bazabench_topology_arg([ this.master() ]) ]
			const kid = $node.child_process.spawn( process.execPath, args, {
				cwd: dir,
				env: { ... process.env, XDG_DATA_HOME: $node.path.join( dir, 'key' ) },
				stdio: [ 'pipe', 'ignore', 'inherit' ],
			} )

			return Object.assign( kid, { destructor: ()=> kid.kill() } )
		}

		@ $mol_action
		call( body: Record< string, string > ) {
			this.kid()
			const reply = this.$.$mol_fetch.json( this.uri(), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify( body ),
			} ) as { result: unknown }
			return reply.result
		}

		ready( limit = 10000 ) {
			for( let spent = 0; spent < limit; spent += 100 ) {
				try {
					return this.call({ cmd: 'ping' })
				} catch( error ) {
					if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
					this.$.$mol_wait_timeout( 100 )
				}
			}
			return $mol_fail( new Error( `Клиент ${ this.uri() } не поднялся за ${ limit } мс` ) )
		}

		make() {
			return this.call({ cmd: 'make' }) as string
		}

		write( land: string, key: string, value: string ) {
			return this.call({ cmd: 'write', land, key, value }) as { started: number, saved: number }
		}

		watch( land: string, key: string, value: string ) {
			return this.call({ cmd: 'watch', land, key, value }) as number | null
		}

		wait( land: string, key: string, value: string, limit = 30000 ) {
			for( let spent = 0; spent < limit; spent += 16 ) {
				const seen = this.watch( land, key, value )
				if( seen ) return seen
				this.$.$mol_wait_timeout( 16 )
			}
			return $mol_fail( new Error( `Значение не дошло до ${ this.uri() } за ${ limit } мс` ) )
		}

	}

}

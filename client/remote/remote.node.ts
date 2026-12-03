namespace $ {

	export class $bog_bazabench_client_remote extends $mol_object {

		master() {
			return ''
		}

		index() {
			return 0
		}

		dir( kind: string ) {
			const dir = $node.path.resolve( '.bazabench', kind, String( this.index() ) )
			$node.fs.rmSync( dir, { recursive: true, force: true } )
			$node.fs.mkdirSync( $node.path.join( dir, 'key' ), { recursive: true } )
			return dir
		}

		call( body: Record< string, string > ): unknown {
			return $mol_fail( new Error( 'Клиент без транспорта' ) )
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
			return $mol_fail( new Error( `Клиент ${ this } не поднялся за ${ limit } мс` ) )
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
			return $mol_fail( new Error( `Значение не дошло до ${ this } за ${ limit } мс` ) )
		}

	}

}

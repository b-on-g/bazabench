namespace $ {

	export type $bog_bazabench_client_saved = { started: number, saved: number }

	export class $bog_bazabench_client_remote extends $mol_object {

		master() {
			return ''
		}

		index() {
			return 0
		}

		fallback() {
			return [] as readonly string[]
		}

		dir( kind: string ) {
			const dir = $node.path.resolve( '.bazabench', kind, String( this.index() ) )
			$node.fs.rmSync( dir, { recursive: true, force: true } )
			$node.fs.mkdirSync( $node.path.join( dir, 'key' ), { recursive: true } )
			return dir
		}

		@ $mol_mem
		online( next = true ) {
			return next
		}

		@ $mol_mem
		offline( next = false ) {
			return next
		}

		masters() {
			return this.offline() ? [] : [ this.master(), ... this.fallback() ]
		}

		@ $mol_action
		stop() {
			this.online( false )
		}

		@ $mol_action
		start() {
			this.online( true )
			this.ready( 60000 )
			return $mol_wire_sync( Date ).now()
		}

		@ $mol_action
		reconnect( offline: boolean ) {
			this.stop()
			this.offline( offline )
			return this.start()
		}

		call( command: $bog_bazabench_command ): unknown {
			return $mol_fail( new Error( 'Клиент без транспорта' ) )
		}

		@ $mol_action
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

		@ $mol_action
		wait( command: $bog_bazabench_command, limit = 30000, step = 16 ) {
			for( let spent = 0; spent < limit; spent += step ) {
				const seen = this.call( command ) as number | null
				if( seen ) return seen
				this.$.$mol_wait_timeout( step )
			}
			return $mol_fail( new Error( `${ command.cmd } не дождался в ${ this } за ${ limit } мс` ) )
		}

	}

}

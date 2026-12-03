namespace $ {

	export class $bog_bazabench_run extends $mol_object2 {

		static arg( name: string, fallback?: string ) {
			return this.$.$mol_state_arg.value( name ) ?? fallback ?? $mol_fail( new Error( `Нужен ${ name }=…` ) )
		}

		static local() {
			$bog_bazabench_local( Number( this.arg( 'count', '3' ) ), Number( this.arg( 'port', '9100' ) ), process.cwd() )
		}

		static inventory() {
			const stand = JSON.parse( $node.fs.readFileSync( this.arg( 'stand', 'bazabench.json' ), 'utf8' ) ) as $bog_bazabench_stand
			$bog_bazabench_report( $bog_bazabench_inventory( stand ) )
		}

		static client() {
			process.stdin.on( 'end', ()=> process.exit( 0 ) ).resume()
			$bog_bazabench_client_rest.serve()
		}

		@ $mol_mem
		static Delivery() {
			return $bog_bazabench_delivery.make({
				from: $mol_const( this.arg( 'from' ) ),
				to: $mol_const( this.arg( 'to' ) ),
				rounds: $mol_const( Number( this.arg( 'rounds', '20' ) ) ),
				kind: $mol_const( this.arg( 'client', 'node' ) as 'node' | 'browser' ),
			})
		}

		@ $mol_action
		static delivery() {
			this.Delivery().run()
			process.exit( 0 )
		}

	}

	const command = process.argv[ 2 ] as 'local' | 'inventory' | 'client' | 'delivery'
	if( ![ 'local', 'inventory', 'client', 'delivery' ].includes( command ) ) $mol_fail( new Error( 'Команды: local, inventory, client, delivery' ) )

	$mol_wire_async( $bog_bazabench_run )[ command ]()

}

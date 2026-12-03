namespace $ {

	export class $bog_bazabench_run extends $mol_object2 {

		static scenarios() {
			return {
				delivery: $bog_bazabench_delivery,
				catalog: $bog_bazabench_catalog,
				collab: $bog_bazabench_collab,
				slot: $bog_bazabench_slot,
				monitor: $bog_bazabench_monitor,
				stall: $bog_bazabench_stall,
				failover: $bog_bazabench_failover,
			} as Record< string, typeof $bog_bazabench_scenario >
		}

		static arg( name: string, fallback?: string ) {
			return this.$.$mol_state_arg.value( name ) ?? fallback ?? $mol_fail( new Error( `Нужен ${ name }=…` ) )
		}

		static local() {
			const kids = $bog_bazabench_local( Number( this.arg( 'count', '3' ) ), Number( this.arg( 'port', '9100' ) ), process.cwd(), this.$.$mol_state_arg.value( 'log' ) !== null )
			const stop = ()=> { for( const kid of kids ) kid.kill(); process.exit( 0 ) }
			process.on( 'SIGINT', stop )
			process.on( 'SIGTERM', stop )
		}

		static inventory() {
			const stand = JSON.parse( $node.fs.readFileSync( this.arg( 'stand', 'bazabench.json' ), 'utf8' ) ) as $bog_bazabench_inventory_stand
			$bog_bazabench_report( $bog_bazabench_inventory( stand ) )
		}

		static client() {
			process.stdin.on( 'end', ()=> process.exit( 0 ) ).resume()
			$bog_bazabench_client_rest.serve()
		}

		@ $mol_mem_key
		static Scenario( name: string ) {
			return this.scenarios()[ name ].make({})
		}

		@ $mol_action
		static scenario( name: string ) {
			this.Scenario( name ).run()
			process.exit( 0 )
		}

		static main( command: string ) {
			if( command in this.scenarios() ) return $mol_wire_async( this ).scenario( command )
			if( command === 'local' ) return this.local()
			if( command === 'inventory' ) return this.inventory()
			if( command === 'client' ) return this.client()
			return $mol_fail( new Error( `Команды: local, inventory, client, ${ Object.keys( this.scenarios() ).join( ', ' ) }` ) )
		}

	}

	$bog_bazabench_run.main( process.argv[ 2 ] )

}

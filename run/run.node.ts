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
				kind: $mol_const( this.arg( 'client', 'node' ) as $bog_bazabench_client_kind ),
			})
		}

		@ $mol_action
		static delivery() {
			this.Delivery().run()
			process.exit( 0 )
		}

		@ $mol_mem
		static Catalog() {
			return $bog_bazabench_catalog.make({
				masters: $mol_const( this.arg( 'masters' ).split( ',' ) ),
				readers: $mol_const( Number( this.arg( 'readers', '10' ) ) ),
				items: $mol_const( Number( this.arg( 'items', '100' ) ) ),
				layout: $mol_const( this.arg( 'layout', 'node' ) as 'node' | 'area' ),
				rounds: $mol_const( Number( this.arg( 'rounds', '10' ) ) ),
				changes: $mol_const( Number( this.arg( 'changes', '10' ) ) ),
				kind: $mol_const( this.arg( 'client', 'node' ) as $bog_bazabench_client_kind ),
			})
		}

		@ $mol_action
		static catalog() {
			this.Catalog().run()
			process.exit( 0 )
		}

		@ $mol_mem
		static Collab() {
			return $bog_bazabench_collab.make({
				masters: $mol_const( this.arg( 'masters' ).split( ',' ) ),
				members: $mol_const( Number( this.arg( 'members', '5' ) ) ),
				offline: $mol_const( Number( this.arg( 'offline', '2' ) ) ),
				items: $mol_const( Number( this.arg( 'items', '50' ) ) ),
				rounds: $mol_const( Number( this.arg( 'rounds', '10' ) ) ),
				kind: $mol_const( this.arg( 'client', 'node' ) as $bog_bazabench_client_kind ),
			})
		}

		@ $mol_action
		static collab() {
			this.Collab().run()
			process.exit( 0 )
		}

		@ $mol_mem
		static Slot() {
			return $bog_bazabench_slot.make({
				masters: $mol_const( this.arg( 'masters' ).split( ',' ) ),
				clients: $mol_const( Number( this.arg( 'clients', '20' ) ) ),
				slots: $mol_const( Number( this.arg( 'slots', '5' ) ) ),
				kind: $mol_const( this.arg( 'client', 'node' ) as $bog_bazabench_client_kind ),
			})
		}

		@ $mol_action
		static slot() {
			this.Slot().run()
			process.exit( 0 )
		}

		@ $mol_mem
		static Monitor() {
			return $bog_bazabench_monitor.make({
				masters: $mol_const( this.arg( 'masters' ).split( ',' ) ),
				hosts: $mol_const( Number( this.arg( 'hosts', '10' ) ) ),
				agents: $mol_const( Number( this.arg( 'agents', '10' ) ) ),
				ticks: $mol_const( Number( this.arg( 'ticks', '10' ) ) ),
				interval: $mol_const( Number( this.arg( 'interval', '1000' ) ) ),
				layout: $mol_const( this.arg( 'layout', 'shared' ) as 'shared' | 'agent' | 'host' ),
				kind: $mol_const( this.arg( 'client', 'node' ) as $bog_bazabench_client_kind ),
			})
		}

		@ $mol_action
		static monitor() {
			this.Monitor().run()
			process.exit( 0 )
		}

	}

	const command = process.argv[ 2 ] as 'local' | 'inventory' | 'client' | 'delivery' | 'catalog' | 'collab' | 'slot' | 'monitor'
	if( ![ 'local', 'inventory', 'client', 'delivery', 'catalog', 'collab', 'slot', 'monitor' ].includes( command ) ) $mol_fail( new Error( 'Команды: local, inventory, client, delivery, catalog, collab, slot, monitor' ) )

	$mol_wire_async( $bog_bazabench_run )[ command ]()

}

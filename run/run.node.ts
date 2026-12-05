namespace $ {

	export class $bog_bazabench_run extends $mol_object2 {

		static scenarios() {
			return { ... $bog_bazabench_scenarios(), suite: $bog_bazabench_suite } as Record< string, typeof $bog_bazabench_scenario >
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

		static up() {

			const hosts = $bog_bazabench_targets( process.argv.slice( 3 ) )
			if( !hosts.length ) $mol_fail( new Error( 'Укажи серверы: up root@1.2.3.4 root@5.6.7.8 …' ) )

			const inventory = $bog_bazabench_inventory({ name: this.arg( 'name', 'bench' ), tag: this.arg( 'tag', 'master' ), hosts })
			const jump = this.$.$mol_state_arg.value( 'jump' )
			if( jump ) for( const host of Object.values( inventory.all.hosts ) ) Object.assign( host, { ansible_ssh_common_args: `-o ProxyJump=${ jump }` } )
			const masters = Object.values( inventory.all.hosts ).map( host => `https://${ host.baza_domain }/` )

			const dir = $node.path.resolve( '.bazabench' )
			$node.fs.mkdirSync( dir, { recursive: true } )
			$node.fs.writeFileSync( $node.path.join( dir, 'inventory.json' ), JSON.stringify( inventory, null, '\t' ) )
			$node.fs.writeFileSync( $node.path.join( dir, 'masters.json' ), JSON.stringify( masters, null, '\t' ) )

			$bog_bazabench_ansible( [ '-i', $node.path.join( dir, 'inventory.json' ), $bog_bazabench_ansible_playbook( 'master.yml' ) ], true )
			for( const master of masters ) process.stdout.write( master + '\n' )

			return $mol_wire_async( this ).scenario( 'suite' )
		}

		static client() {
			process.on( 'unhandledRejection', error => $mol_fail_log( error ) )
			process.stdin.on( 'end', ()=> process.exit( 0 ) ).resume()
			$bog_bazabench_client_rest.serve()
		}

		@ $mol_mem_key
		static Scenario( name: string ) {
			return this.scenarios()[ name ].make({})
		}

		@ $mol_action
		static scenario( name: string ) {
			this.Scenario( name ).go()
			process.exit( 0 )
		}

		static main( command: string ) {
			if( command in this.scenarios() ) return $mol_wire_async( this ).scenario( command )
			if( command === 'up' ) return this.up()
			if( command === 'local' ) return this.local()
			if( command === 'inventory' ) return this.inventory()
			if( command === 'client' ) return this.client()
			return $mol_fail( new Error( `Команды: up, local, inventory, client, ${ Object.keys( this.scenarios() ).join( ', ' ) }` ) )
		}

	}

	$bog_bazabench_run.main( process.argv[ 2 ] )

}

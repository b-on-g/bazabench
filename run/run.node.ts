namespace $ {

	export class $bog_bazabench_run extends $mol_object2 {

		static scenarios() {
			return { ... $bog_bazabench_scenarios(), suite: $bog_bazabench_suite, limit: $bog_bazabench_limit, load: $bog_bazabench_limit_load } as Record< string, typeof $bog_bazabench_scenario >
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

		static prep() {

			const targets = $bog_bazabench_targets( process.argv.slice( 3 ) )
			if( !targets.length ) $mol_fail( new Error( 'Укажи серверы: up root@1.2.3.4 root@5.6.7.8 …' ) )

			const gen = Number( this.arg( 'gen', '0' ) )
			if( gen >= targets.length ) $mol_fail( new Error( `Генераторов ${ gen }, а серверов ${ targets.length }: мастерам не осталось` ) )

			const jump = this.$.$mol_state_arg.value( 'jump' )
			const gen_jump = this.$.$mol_state_arg.value( 'gen_jump' )
			const stand: $bog_bazabench_inventory_stand = {
				name: this.arg( 'name', 'bench' ),
				tag: this.arg( 'tag', 'master' ),
				... jump ? { jump } : {},
				hosts: [
					... targets.slice( 0, targets.length - gen ),
					... targets.slice( targets.length - gen ).map( ( host, index )=> ({ ... host, name: 'g' + index, role: 'gen' as const, ... gen_jump ? { jump: gen_jump } : {} }) ),
				],
			}
			const inventory = $bog_bazabench_inventory( stand )
			const masters = Object.values( inventory.all.children.masters.hosts ).map( host => `https://${ host.baza_domain }/` )

			const dir = $node.path.resolve( '.bazabench' )
			$node.fs.mkdirSync( dir, { recursive: true } )
			$node.fs.writeFileSync( $node.path.join( dir, 'stand.json' ), JSON.stringify( stand, null, '\t' ) )
			$node.fs.writeFileSync( $node.path.join( dir, 'inventory.json' ), JSON.stringify( inventory, null, '\t' ) )
			$node.fs.writeFileSync( $node.path.join( dir, 'masters.json' ), JSON.stringify( masters, null, '\t' ) )

			$bog_bazabench_ansible( [
				'-i', $node.path.join( dir, 'inventory.json' ),
				$bog_bazabench_ansible_playbook( 'prep.yml' ),
				'-e', JSON.stringify({ bundle: $node.path.resolve( this.arg( 'bundle', process.argv[1] ) ) }),
			], true )
			for( const master of masters ) process.stdout.write( master + '\n' )

			return gen
		}

		static up() {
			const gen = this.prep()
			return $mol_wire_async( this ).scenario( gen ? 'limit' : 'suite' )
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
			if( command === 'prep' ) return this.prep()
			if( command === 'local' ) return this.local()
			if( command === 'inventory' ) return this.inventory()
			if( command === 'client' ) return this.client()
			return $mol_fail( new Error( `Команды: up, prep, local, inventory, client, ${ Object.keys( this.scenarios() ).join( ', ' ) }` ) )
		}

	}

	$bog_bazabench_run.main( process.argv[ 2 ] )

}

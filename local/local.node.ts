namespace $ {

	export type $bog_bazabench_local_say = ( line: string )=> void

	export function $bog_bazabench_local_hosts( count: number, port: number ) {
		return Array.from( { length: count }, ( _, index )=> ({
			name: 'm' + index,
			url: `http://127.0.0.1:${ port + index }/`,
		}) )
	}

	export function $bog_bazabench_local_master(
		root: string,
		name: string,
		port: number,
		masters: readonly string[],
		log: boolean,
		say: $bog_bazabench_local_say,
	) {

		const bundle = $node.path.resolve( root, 'giper/baza/app/run/-/node.js' )
		if( !$node.fs.existsSync( bundle ) ) $mol_fail( new Error( `Нет ${ bundle }, собери: npx mam giper/baza/app/run` ) )

		const dir = $node.path.resolve( root, '.bazabench', name )
		$node.fs.mkdirSync( $node.path.join( dir, 'key' ), { recursive: true } )

		const args = [ bundle, `port=${ port }`, ... log ? [ 'giper_baza_log' ] : [], $bog_bazabench_topology_arg( masters ) ]
		const kid = $node.child_process.spawn( 'node', args, {
			cwd: dir,
			env: { ... process.env, XDG_DATA_HOME: $node.path.join( dir, 'key' ) },
		} )

		const out = ( chunk: Buffer )=> {
			for( const line of chunk.toString().split( '\n' ) ) if( line ) say( `${ name } ${ line }` )
		}
		kid.stdout.on( 'data', out )
		kid.stderr.on( 'data', out )

		say( `${ name } http://127.0.0.1:${ port }/ → [${ masters.join( ', ' ) }]` )
		return kid
	}

	export function $bog_bazabench_local(
		count: number,
		port: number,
		root: string,
		log = false,
		say: $bog_bazabench_local_say = line => { process.stdout.write( line + '\n' ) },
	) {
		const hosts = $bog_bazabench_local_hosts( count, port )
		const masters = $bog_bazabench_topology( hosts )
		return hosts.map( ( host, index )=> $bog_bazabench_local_master( root, host.name, port + index, masters.get( host.name )!, log, say ) )
	}

}

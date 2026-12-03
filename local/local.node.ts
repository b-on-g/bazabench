namespace $ {

	export function $bog_bazabench_local(
		count: number,
		port: number,
		root: string,
		log = false,
		say = ( line: string )=> { process.stdout.write( line + '\n' ) },
	) {

		const bundle = $node.path.resolve( root, 'giper/baza/app/run/-/node.js' )
		if( !$node.fs.existsSync( bundle ) ) $mol_fail( new Error( `Нет ${ bundle }, собери: npx mam giper/baza/app/run` ) )

		const hosts = Array.from( { length: count }, ( _, index )=> ({
			name: 'm' + index,
			url: `http://127.0.0.1:${ port + index }/`,
		}) )
		const masters = $bog_bazabench_topology( hosts )

		const kids = hosts.map( ( host, index )=> {

			const dir = $node.path.resolve( root, '.bazabench', host.name )
			$node.fs.mkdirSync( $node.path.join( dir, 'key' ), { recursive: true } )

			const args = [ bundle, `port=${ port + index }`, ... log ? [ 'giper_baza_log' ] : [], $bog_bazabench_topology_arg( masters.get( host.name )! ) ]
			const kid = $node.child_process.spawn( 'node', args, {
				cwd: dir,
				env: { ... process.env, XDG_DATA_HOME: $node.path.join( dir, 'key' ) },
			} )

			const out = ( chunk: Buffer )=> {
				for( const line of chunk.toString().split( '\n' ) ) if( line ) say( `${ host.name } ${ line }` )
			}
			kid.stdout.on( 'data', out )
			kid.stderr.on( 'data', out )

			say( `${ host.name } ${ host.url } → [${ masters.get( host.name )!.join( ', ' ) }]` )
			return kid

		} )

		return kids
	}

}

namespace $ {

	const commands: Record< string, ()=> unknown > = {

		local: ()=> $bog_bazabench_local(
			Number( $mol_state_arg.value( 'count' ) ?? 3 ),
			Number( $mol_state_arg.value( 'port' ) ?? 9100 ),
			process.cwd(),
		),

		inventory: ()=> {
			const file = $mol_state_arg.value( 'stand' ) ?? 'bazabench.json'
			const stand = JSON.parse( $node.fs.readFileSync( file, 'utf8' ) ) as $bog_bazabench_stand
			process.stdout.write( JSON.stringify( $bog_bazabench_inventory( stand ), null, '\t' ) + '\n' )
		},

	}

	const command = commands[ process.argv[ 2 ] ]
	if( !command ) $mol_fail( new Error( `Команды: ${ Object.keys( commands ).join( ', ' ) }` ) )

	command()

}

namespace $ {

	$bog_bazabench_local(
		Number( $mol_state_arg.value( 'count' ) ?? 3 ),
		Number( $mol_state_arg.value( 'port' ) ?? 9100 ),
		process.cwd(),
	)

}

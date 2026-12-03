namespace $ {

	const event = ( master: string, message: string, port: string, land: string )=> [
		`${ master } come`,
		`${ master } \tplace \\$giper_baza_glob.yard<>`,
		`${ master } \tmessage \\${ message }`,
		`${ master } \tport \\"${ port }"`,
		`${ master } \tland \\$giper_baza_glob.Land<${ land }>`,
		`${ master } \ttime \\2026-12-03T16:47:26.544Z`,
	].join( '\n' )

	$mol_test({

		'answered face is not reported'() {
			const log = [ event( 'm0', 'Take Face', '#A', 'L1' ), event( 'm0', 'Send Face', '#A', 'L1' ) ].join( '\n' )
			$mol_assert_equal( $bog_bazabench_stall_faces( log ), [] )
		},

		'face without reply into the same port is reported once'() {
			const log = [
				event( 'm0', 'Take Face', '#A', 'L1' ),
				event( 'm0', 'Send Face', '#B', 'L1' ),
				event( 'm0', 'Take Face', '#A', 'L1' ),
			].join( '\n' )
			$mol_assert_equal( $bog_bazabench_stall_faces( log ), [ { master: 'm0', port: '"#A"', land: 'L1' } ] )
		},

		'same port on another master is another port'() {
			const log = [ event( 'm1', 'Take Face', '#A', 'L1' ), event( 'm0', 'Send Face', '#A', 'L1' ) ].join( '\n' )
			$mol_assert_equal( $bog_bazabench_stall_faces( log ), [ { master: 'm1', port: '"#A"', land: 'L1' } ] )
		},

	})

}

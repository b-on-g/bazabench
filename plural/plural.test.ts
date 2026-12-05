namespace $ {

	const forms = [ 'значение', 'значения', 'значений' ] as const

	$mol_test({

		'one, few and many forms'() {
			$mol_assert_equal( $bog_bazabench_plural_count( 41, forms ), '41 значение' )
			$mol_assert_equal( $bog_bazabench_plural_count( 3, forms ), '3 значения' )
			$mol_assert_equal( $bog_bazabench_plural_count( 5, forms ), '5 значений' )
			$mol_assert_equal( $bog_bazabench_plural_count( 0, forms ), '0 значений' )
		},

		'teens take many form'() {
			$mol_assert_equal( $bog_bazabench_plural( 11, forms ), 'значений' )
			$mol_assert_equal( $bog_bazabench_plural( 112, forms ), 'значений' )
			$mol_assert_equal( $bog_bazabench_plural( 121, forms ), 'значение' )
		},

		'fraction takes few form'() {
			$mol_assert_equal( $bog_bazabench_plural( 1.5, forms ), 'значения' )
		},

	})

}

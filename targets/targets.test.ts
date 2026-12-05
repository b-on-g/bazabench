namespace $ {

	$mol_test({

		'user@ip and bare ip with root by default'() {
			$mol_assert_equal( $bog_bazabench_targets([ 'ubuntu@1.2.3.4', '5.6.7.8' ]), [
				{ name: 'h0', ip: '1.2.3.4', user: 'ubuntu' },
				{ name: 'h1', ip: '5.6.7.8', user: 'root' },
			] )
		},

		'named arguments are not servers'() {
			$mol_assert_equal( $bog_bazabench_targets([ 'root@1.1.1.1', 'tag=master', '' ]), [ { name: 'h0', ip: '1.1.1.1', user: 'root' } ] )
		},

		'garbage fails'() {
			$mol_assert_fail( ()=> $bog_bazabench_targets([ 'root@ 1.1.1.1' ]), 'Не понял сервер «root@ 1.1.1.1», нужно user@ip' )
		},

	})

}

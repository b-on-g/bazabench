namespace $ {

	const hosts = [
		{ name: 'a', url: 'http://a/' },
		{ name: 'b', url: 'http://b/' },
		{ name: 'c', url: 'http://c/' },
	]

	$mol_test({

		'first host is isolated root, others fall back in inventory order'() {
			const masters = $bog_bazabench_topology( hosts )
			$mol_assert_equal( masters.get( 'a' ), [] )
			$mol_assert_equal( masters.get( 'b' ), [ 'http://a/', 'http://c/' ] )
			$mol_assert_equal( masters.get( 'c' ), [ 'http://a/', 'http://b/' ] )
		},

		'explicit upstream builds a chain'() {
			const masters = $bog_bazabench_topology([
				hosts[0],
				{ ... hosts[1], upstream: [ 'a' ] },
				{ ... hosts[2], upstream: [ 'b' ] },
			])
			$mol_assert_equal( masters.get( 'c' ), [ 'http://b/' ] )
		},

		'empty upstream makes another root'() {
			const masters = $bog_bazabench_topology([ hosts[0], { ... hosts[1], upstream: [] } ])
			$mol_assert_equal( masters.get( 'b' ), [] )
		},

		'arg isolates root with empty list'() {
			$mol_assert_equal( $bog_bazabench_topology_arg( [] ), 'giper_baza_yard_masters=' )
			$mol_assert_equal( $bog_bazabench_topology_arg( [ 'http://a/', 'http://b/' ] ), 'giper_baza_yard_masters=http://a/,http://b/' )
		},

		'tree hangs every host on its parent with ancestors as fallback'() {
			const five = [ ... hosts, { name: 'd', url: 'http://d/' }, { name: 'e', url: 'http://e/' } ]
			const masters = $bog_bazabench_topology( $bog_bazabench_topology_shape( five, 'tree', 2 ) )
			$mol_assert_equal( masters.get( 'a' ), [] )
			$mol_assert_equal( masters.get( 'b' ), [ 'http://a/' ] )
			$mol_assert_equal( masters.get( 'd' ), [ 'http://b/', 'http://a/' ] )
			$mol_assert_equal( masters.get( 'e' ), [ 'http://b/', 'http://a/' ] )
		},

		'star shape drops explicit upstream'() {
			const masters = $bog_bazabench_topology( $bog_bazabench_topology_shape([ hosts[0], { ... hosts[1], upstream: [] } ], 'star' ) )
			$mol_assert_equal( masters.get( 'b' ), [ 'http://a/' ] )
		},

		'hops count links between masters'() {
			const star = $bog_bazabench_topology_hops( hosts )
			$mol_assert_equal( [ star( 0, 0 ), star( 0, 1 ), star( 1, 2 ) ], [ 0, 1, 2 ] )
			const five = [ ... hosts, { name: 'd', url: 'http://d/' }, { name: 'e', url: 'http://e/' } ]
			const tree = $bog_bazabench_topology_hops( $bog_bazabench_topology_shape( five, 'tree', 2 ) )
			$mol_assert_equal( [ tree( 3, 4 ), tree( 3, 2 ), tree( 4, 0 ) ], [ 2, 3, 2 ] )
		},

		'wrong inventory fails'() {
			$mol_assert_fail( ()=> $bog_bazabench_topology([ hosts[0], hosts[0] ]), 'Имена серверов повторяются' )
			$mol_assert_fail( ()=> $bog_bazabench_topology([ { ... hosts[0], upstream: [ 'a' ] } ]), 'a смотрит сам на себя' )
			$mol_assert_fail( ()=> $bog_bazabench_topology([ { ... hosts[0], upstream: [ 'x' ] } ]), 'Нет сервера x' )
		},

	})

}

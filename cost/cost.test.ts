namespace $ {

	$mol_test({

		'cpu seconds and disk growth between snapshots'() {
			const before = { m0: { cpu_usec: 1_000_000, memory: 100 * 2 ** 20, peak: 120 * 2 ** 20, disk_kb: 500 } }
			const after = { m0: { cpu_usec: 3_500_000, memory: 150 * 2 ** 20, peak: 180 * 2 ** 20, disk_kb: 800 } }
			$mol_assert_equal( $bog_bazabench_cost( before, after ), { m0: { cpu_s: 2.5, memory_mb: 150, peak_mb: 180, disk_kb: 300 } } )
		},

		'host without earlier snapshot has no deltas'() {
			const after = { m1: { cpu_usec: 1, memory: 2 ** 20, peak: null, disk_kb: 10 } }
			$mol_assert_equal( $bog_bazabench_cost( {}, after ), { m1: { cpu_s: null, memory_mb: 1, peak_mb: null, disk_kb: null } } )
		},

	})

}

namespace $ {

	const same = ( value: number, count: number )=> $bog_bazabench_limit_sketch( Array.from( { length: count }, ()=> value ) )

	const gen = ( step: number, agents: number, near: number, far: number ) => ({
		step,
		agents,
		from: step * 10000,
		to: step * 10000 + 10000,
		written: agents * 10,
		hops: {
			'0': { delivered: agents * 10, sketch: same( near, 100 ) },
			'2': { delivered: agents * 10, sketch: same( far, 100 ) },
		},
		gen_cpu: .3,
	})

	const snap = ( at: number, cpu_s: number )=> ({ at, cpu_usec: cpu_s * 1e6, memory: 200 * 2 ** 20, cores: 2, ram_kb: 4 * 2 ** 20 })

	const snaps = {
		h0: [ snap( 0, 0 ), snap( 10000, 2 ), snap( 20000, 12 ), snap( 30000, 30 ) ],
		h1: [ snap( 0, 0 ), snap( 10000, 1 ), snap( 20000, 3 ), snap( 30000, 6 ) ],
	}

	const options = { masters: 2, slo: 1000, cpu: .9, root: 'h0' }

	$mol_test({

		'cpu of master is busy cores over snapshots inside window'() {
			$mol_assert_equal( $bog_bazabench_limit_merge_cpu( snaps.h0, 10000, 20000 ), { cores_used: 1, share: .5, memory_mb: 200, cores: 2, ram_gb: 4 } )
			$mol_assert_equal( $bog_bazabench_limit_merge_cpu( snaps.h0, 40000, 50000 ), null )
		},

		'generators of one step add up'() {
			const steps = $bog_bazabench_limit_merge( [ [ gen( 0, 50, 40, 140 ) ], [ gen( 0, 50, 60, 160 ) ] ], snaps, options )
			$mol_assert_equal( steps.length, 1 )
			$mol_assert_equal( steps[0].written, 100 )
			$mol_assert_equal( steps[0].passed, 100 )
			$mol_assert_equal( steps[0].hops[ '0' ].median, 60 )
			$mol_assert_equal( steps[0].latency.p95, 160 )
			$mol_assert_equal( steps[0].verdict, 'ok' )
		},

		'own lands: passed between masters is measured against shared writes only'() {
			const own = { ... gen( 0, 50, 40, 140 ), far_expected: 50, hops: {
				'0': { delivered: 500, sketch: same( 40, 100 ) },
				'2': { delivered: 40, sketch: same( 140, 100 ) },
			} }
			const steps = $bog_bazabench_limit_merge( [ [ own ] ], snaps, options )
			$mol_assert_equal( steps[0].written, 50 )
			$mol_assert_equal( steps[0].passed, 40 )
			$mol_assert_equal( steps[0].verdict, 'ok' )
		},

		'photos are reported apart from text'() {
			const chat = { ... gen( 0, 50, 40, 140 ), kinds: { photo: { written: 20, delivered: 40, sketch: same( 900, 100 ) } } }
			const steps = $bog_bazabench_limit_merge( [ [ chat ] ], snaps, options )
			$mol_assert_equal( steps[0].kinds.photo.written, 2 )
			$mol_assert_equal( steps[0].kinds.photo.delivered, 4 )
			$mol_assert_equal( steps[0].kinds.photo.p95, 900 )
			$mol_assert_equal( steps[0].latency.p95, 140 )
		},

		'step is merged only when every generator reported it'() {
			const steps = $bog_bazabench_limit_merge( [ [ gen( 0, 50, 40, 140 ), gen( 1, 100, 40, 140 ) ], [ gen( 0, 50, 40, 140 ) ] ], snaps, options )
			$mol_assert_equal( steps.length, 1 )
		},

		'slow delivery and busy master stop the ladder'() {
			const steps = $bog_bazabench_limit_merge( [ [ gen( 0, 50, 40, 140 ), gen( 1, 100, 40, 1400 ), gen( 2, 200, 40, 140 ) ] ], snaps, options )
			$mol_assert_equal( steps.map( one => one.verdict ), [ 'ok', 'slow', 'cpu' ] )
			$mol_assert_equal( steps[2].busiest, 'h0' )
		},

		'capacity is best passing step with cpu per thousand writes and hop cost'() {
			const steps = $bog_bazabench_limit_merge( [ [ gen( 0, 50, 40, 140 ), gen( 1, 100, 40, 140 ), gen( 2, 200, 40, 140 ) ] ], snaps, options )
			const capacity = $bog_bazabench_limit_capacity( steps, 'h0' )
			$mol_assert_equal( capacity.capacity, 100 )
			$mol_assert_equal( capacity.per_master, 50 )
			$mol_assert_equal( capacity.cpu_per_1000, 12 )
			$mol_assert_equal( capacity.root_share, .5 )
			$mol_assert_equal( capacity.leaf_share, .1 )
			$mol_assert_equal( capacity.reason, 'cpu' )
			$mol_assert_equal( capacity.bottleneck, 'h0' )
			$mol_assert_equal( capacity.hop_ms, 50 )
			$mol_assert_equal( [ capacity.cores, capacity.ram_gb ], [ 2, 4 ] )
		},

	})

}

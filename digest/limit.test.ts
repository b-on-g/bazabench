namespace $ {

	const step = ( masters: number, shape: string, index: number, passed: number, p95: number )=> ({
		scenario: 'limit', phase: 'step', masters, shape, step: index, agents: 25 * 2 ** index, passed, latency: { median: p95 / 2, p95 },
	})

	const lines = [
		{ phase: 'meta', scenarios: [ 'limit' ] },
		step( 1, 'star', 0, 25, 40 ),
		step( 1, 'star', 1, 50, 1400 ),
		{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', capacity: 200, per_master: 200, p95: 300, cpu_per_1000: 4.5, reason: 'slow', limit_agents: 400, limit_written: 400, limit_p95: 1400, root_share: .5, leaf_share: null, hop_ms: null, cores: 2, ram_gb: 3.8, slo: 1000, stalled: false },
		step( 4, 'star', 0, 100, 60 ),
		{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'star', capacity: 500, per_master: 125, p95: 600, cpu_per_1000: 5, reason: 'cpu', limit_agents: 200, limit_written: 800, limit_p95: 900, root_share: .7, leaf_share: .2, limit_root_share: .92, limit_leaf_share: .3, hop_ms: 40, cores: 2, ram_gb: 3.8, slo: 1000, stalled: false },
		step( 4, 'tree', 0, 100, 70 ),
		{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'tree', capacity: 600, per_master: 150, p95: 700, cpu_per_1000: 4.8, reason: 'slow', limit_agents: 400, limit_written: 1600, limit_p95: 1500, root_share: .4, leaf_share: .4, hop_ms: 45, cores: 2, ram_gb: 3.8, slo: 1000, stalled: true },
	]

	const section = ()=> $bog_bazabench_digest.split( lines, [ 'limit' ] )[0]

	$mol_test({

		'brief answers capacity of one master'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[0], 'Мастер на 2 vCPU и 4 ГБ держит 200 записей/с при p95 до 1000 мс, каждая 1000 записей стоит ему 4,5 с CPU.' )
		},

		'brief answers capacity of tree with hop cost'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[1], 'На 4 мастерах деревом общая ёмкость 600 записей/с, это 150 записей/с на мастер, каждый прыжок между мастерами добавляет 45 мс к доставке.' )
		},

		'brief tells when root of star is the bottleneck'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[4], 'Корень звезды упирается первым: на 4 мастерах звездой под нагрузкой 800 записей/с корень занят на 92% CPU, самый занятый лист на 30%.' )
		},

		'brief sizes masters from capacity per master of tree'() {
			const formula = $bog_bazabench_digest.summary([ section() ])[5]
			$mol_assert_equal( formula.includes( 'мастеров = записей в секунду / (150 × 0,7)' ), true )
			$mol_assert_equal( formula.includes( '1 000 записей/с, это 10 мастеров' ), true )
			$mol_assert_equal( formula.includes( '1 667 записей/с, это 16 мастеров' ), true )
		},

		'stalled forwarding is a problem'() {
			const last = $bog_bazabench_digest.summary([ section() ]).pop()!
			$mol_assert_equal( last, 'Найдены проблемы: на 4 мастерах деревом пересылка между мастерами не шла, это известное зависание из stall/README.md.' )
		},

		'figures of limit'() {
			const titles = $bog_bazabench_digest.figures( section() ).map( one => one.title )
			$mol_assert_equal( titles, [
				'Прошло записей в секунду по ступеням',
				'p95 доставки по ступеням',
				'Общая ёмкость по числу мастеров',
				'CPU мастеров на 1000 записей',
				'CPU корня и листьев звезды на пределе',
			] )
		},

		'configuration failing the first step reports load it did not hold'() {
			const failed = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 2, shape: 'star', capacity: 0, per_master: 0, p95: null, cpu_per_1000: null, reason: 'slow', limit_agents: 50, limit_written: 100, limit_p95: 9400, hop_ms: null, slo: 1000 },
			]
			const facts = $bog_bazabench_digest.facts( $bog_bazabench_digest.split( failed, [ 'limit' ] )[0] )
			$mol_assert_equal( facts, [ '2 мастера, звезда: ёмкость меньше 100 записей/с: уже при такой нагрузке p95 9400 мс. На ступени 50 агентов на мастер: p95 доставки выше порога.' ] )
		},

	})

}

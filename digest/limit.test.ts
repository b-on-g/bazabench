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
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[0], 'Один мастер на 2 vCPU и 4 ГБ держит 200 записей/с, это 12 000 записей в минуту с доставкой до 1000 мс; 1000 записей стоят ему 4,5 с CPU.' )
		},

		'brief tells that capacity grows with masters'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[1], 'С числом мастеров общая ёмкость растёт: 4 мастера 600 записей/с против 200 записей/с у одного.' )
		},

		'brief shows root load of star when measured'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ])[2], 'Под нагрузкой 800 записей/с корень звезды занят на 92% CPU, листья до 30%.' )
		},

		'brief sizes masters from capacity per master when it scales'() {
			const formula = $bog_bazabench_digest.summary([ section() ])[3]
			$mol_assert_equal( formula.includes( 'мастеров = записей в секунду / (150 × 0,7)' ), true )
			$mol_assert_equal( formula.includes( 'обслуживает 1050 пользователей по 6 записей в минуту' ), true )
		},

		'brief tells when adding masters does not scale'() {
			const wall = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', capacity: 404, per_master: 404, reason: 'slow', limit_written: 805, limit_p95: 1391, hop_ms: null, cores: null, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 2, shape: 'star', capacity: 20, per_master: 10, reason: 'slow', limit_written: 50, limit_p95: 9703, hop_ms: 8, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'star', capacity: 0, per_master: 0, reason: 'slow', limit_written: 40, limit_p95: 8429, hop_ms: -240, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'tree', capacity: 0, per_master: 0, reason: 'slow', limit_written: 40, limit_p95: 9109, hop_ms: 125, slo: 1000 },
			]
			$mol_assert_equal( $bog_bazabench_digest.summary( $bog_bazabench_digest.split( wall, [ 'limit' ] ) ), [
				'Один мастер держит 404 записи/с, это 24 240 записей в минуту с доставкой до 1000 мс.',
				'Горизонтально масштабироваться сейчас нельзя: добавление мастеров снижает общую ёмкость. 2 мастера 20 записей/с, 4 мастера меньше 40 записей/с против 404 записи/с у одного мастера.',
				'Звезда и дерево на 4 мастерах упираются одинаково, значит, узкое место в пересылке между мастерами, а не в корне.',
				'Прыжок между мастерами без нагрузки стоит 8 мс, а под нагрузкой p95 доходит до 9703 мс: задержку даёт пересылка Базы, а не сеть.',
				'Пока пересылка не исправлена, рост возможен только за счёт более мощного одного мастера. Одного такого мастера с запасом 30% хватает на 2828 пользователей по 6 записей в минуту или 16 968 пользователей по одной записи в минуту.',
			] )
		},

		'brief after the fix: wall is gone, second master adds no capacity'() {
			const before = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', capacity: 404, per_master: 404, p95: 907, reason: 'slow', limit_agents: 800, limit_written: 805, limit_p95: 1391, hop_ms: null, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 2, shape: 'star', capacity: 20, per_master: 10, p95: 532, reason: 'slow', limit_agents: 25, limit_written: 50, limit_p95: 9703, hop_ms: 8, slo: 1000 },
			]
			const after = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', capacity: 1600, per_master: 1600, p95: 342, cpu_per_1000: null, reason: 'top', limit_agents: null, limit_written: null, limit_p95: null, hop_ms: null, cores: null, ram_gb: null, slo: 1000, stalled: false },
				{ scenario: 'limit', phase: 'capacity', masters: 2, shape: 'star', capacity: 800, per_master: 400, p95: 397, cpu_per_1000: null, reason: 'slow', limit_agents: 800, limit_written: 1601, limit_p95: 1589, hop_ms: 26, cores: null, ram_gb: null, slo: 1000, stalled: false },
			]
			const mine = $bog_bazabench_digest.split( after, [ 'limit' ] )
			const other = $bog_bazabench_digest.split( before, [ 'limit' ] )
			$mol_assert_equal( $bog_bazabench_digest.summary( mine, other ), [
				'По сравнению с прогоном «до» ёмкость выросла: 1 мастер не меньше 1600 записей/с вместо 404, 2 мастера 800 записей/с вместо 20.',
				'Один мастер держит не меньше 1600 записей/с, это 96 000 записей в минуту с доставкой до 1000 мс. Предел не найден: на верхней ступени p95 342 мс, больше нагрузки не подавали.',
				'Второй мастер пока не добавляет ёмкости: в этом сценарии каждая запись нужна клиентам каждого мастера, поэтому каждый мастер пропускает весь поток. 2 мастера 800 записей/с против не меньше 1600 записей/с у одного.',
				'На 2 мастерах p95 397 мс на потоке 800 записей/с и уже 1589 мс на потоке 1600 записей/с. Прыжок между мастерами без нагрузки стоит 26 мс, так что задержку даёт пересылка Базы, а не сеть.',
				'Пока рост возможен только за счёт более мощного одного мастера. Одного такого мастера с запасом 30% хватает не меньше чем на 11 200 пользователей по 6 записей в минуту или 67 200 пользователей по одной записи в минуту.',
			] )
			const key = $bog_bazabench_digest.key( mine, other, 'ПР 42', '2026-12-06' )
			$mol_assert_equal( key[0].labels, [ '1', '2' ] )
			$mol_assert_equal( key[0].series.map( one => [ one.title, one.values ] ), [ [ 'ПР 42', [ 1600, 800 ] ], [ '2026-12-06', [ 404, 20 ] ] ] )
			$mol_assert_equal( $bog_bazabench_digest.key( mine, [], 'ПР 42', '' )[0].title, 'Общая ёмкость по числу мастеров' )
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

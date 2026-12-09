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

		'brief of scaling run'() {
			$mol_assert_equal( $bog_bazabench_digest.summary([ section() ]).slice( 0, 3 ), [
				'Один мастер на 2 vCPU и 4 ГБ держит 200 записей/с, p95 доставки 300 мс.',
				'Четыре мастера держат 600 записей/с. Ёмкость растёт с числом мастеров.',
				'Каждый мастер добавляет 1050 пользователей, пишущих раз в 10 секунд.',
			] )
		},

		'brief tells when adding masters does not scale'() {
			const wall = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', capacity: 404, per_master: 404, p95: 907, reason: 'slow', limit_written: 805, limit_p95: 1391, hop_ms: null, cores: null, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 2, shape: 'star', capacity: 20, per_master: 10, reason: 'slow', limit_written: 50, limit_p95: 9703, hop_ms: 8, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'star', capacity: 0, per_master: 0, reason: 'slow', limit_written: 40, limit_p95: 8429, hop_ms: -240, slo: 1000 },
				{ scenario: 'limit', phase: 'capacity', masters: 4, shape: 'tree', capacity: 0, per_master: 0, reason: 'slow', limit_written: 40, limit_p95: 9109, hop_ms: 125, slo: 1000 },
			]
			$mol_assert_equal( $bog_bazabench_digest.summary( $bog_bazabench_digest.split( wall, [ 'limit' ] ) ), [
				'Один мастер держит 404 записи/с, p95 доставки 907 мс.',
				'Несколько мастеров: 2 мастера 20 записей/с, 4 мастера меньше 40 записей/с. Это меньше, чем у одного: пересылка между мастерами не справляется.',
				'Одного мастера хватает на 2828 пользователей, пишущих раз в 10 секунд.',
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
				'Один мастер держит в 4 раза больше: не меньше 1600 записей/с вместо 404, p95 доставки 342 мс.',
				'Два мастера больше не ломаются: 800 записей/с вместо 20. Ёмкость они не удваивают: каждая запись идёт клиентам обоих мастеров.',
				'Одного мастера хватает не меньше чем на 11 200 пользователей, пишущих раз в 10 секунд. В замере все клиенты пишут в общие ленды. Как растёт ёмкость, когда у мастеров свои ленды, он не проверял.',
			] )
			$mol_assert_equal( $bog_bazabench_digest.summary( mine ).slice( 0, 2 ), [
				'Один мастер держит не меньше 1600 записей/с, p95 доставки 342 мс.',
				'Два мастера держат 800 записей/с. Ёмкость они не удваивают: каждая запись идёт клиентам обоих мастеров.',
			] )
			const key = $bog_bazabench_digest.key( mine, $bog_bazabench_digest.split( [ ... before, { scenario: 'limit', phase: 'capacity', masters: 4, shape: 'star', capacity: 0, limit_written: 40, slo: 1000 } ], [ 'limit' ] ), 'с ПР 42', 'до ПР 42' )
			$mol_assert_equal( key[0].labels, [ '1 мастер', '2 мастера' ] )
			$mol_assert_equal( key[0].series.map( one => [ one.title, one.values ] ), [ [ 'до ПР 42', [ 404, 20 ] ], [ 'с ПР 42', [ 1600, 800 ] ] ] )
			$mol_assert_equal( key[0].note, '1 мастер: 404 → 1600+, 2 мастера: 20 → 800.' )
			const four = $bog_bazabench_digest.split( [ ... after, { scenario: 'limit', phase: 'capacity', masters: 4, shape: 'star', capacity: 200, per_master: 50, p95: 108, reason: 'slow', limit_agents: 100, limit_written: 401, limit_p95: 5774, hop_ms: 6, slo: 1000 } ], [ 'limit' ] )
			$mol_assert_equal( $bog_bazabench_digest.summary( four, other )[1], 'Несколько мастеров больше не ломаются: 2 мастера 800 записей/с вместо 20, 4 мастера 200 записей/с. Ёмкость падает с числом мастеров: каждая запись идёт клиентам всех мастеров через пересылку между ними.' )
			$mol_assert_equal( $bog_bazabench_digest.day( '2026-12-08T21:20:13.618Z' ), '8 декабря' )
			$mol_assert_equal( $bog_bazabench_digest.key( mine, [], 'ПР 42', '' )[0].title, 'Общая ёмкость по числу мастеров' )
		},

		'brief tells throughput in megabytes for big records'() {
			const big = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				{ scenario: 'limit', phase: 'capacity', masters: 1, shape: 'star', bytes: 10 * 2 ** 20, capacity: 4, per_master: 4, p95: 368, reason: 'slow', limit_written: 8, limit_p95: 1500, hop_ms: null, slo: 1000 },
			]
			$mol_assert_equal( $bog_bazabench_digest.summary( $bog_bazabench_digest.split( big, [ 'limit' ] ) )[0], 'Один мастер держит 4 записи/с по 10 МБ, это 40 МБ/с, p95 доставки 368 мс.' )
		},

		'chat brief tells dialogs per master against telegram-like threshold'() {
			const chat_step = ( index: number, agents: number, p95: number, photo: number, verdict: string )=> ({
				scenario: 'limit', phase: 'step', profile: 'chat', masters: 1, shape: 'star', step: index, agents, verdict,
				latency: { p95 }, kinds: { photo: { p95: photo }, heavy: { max: 4200 } }, cpu: { h0: { cores_used: .8 } },
			})
			const chat = [
				{ phase: 'meta', scenarios: [ 'limit' ] },
				chat_step( 0, 2, 40, 300, 'ok' ),
				chat_step( 1, 200, 120, 700, 'ok' ),
				chat_step( 2, 400, 450, 1500, 'slow' ),
				{ scenario: 'limit', phase: 'capacity', profile: 'chat', masters: 1, shape: 'star', agents: 200, capacity: 40, reason: 'slow', heavy: 100 * 2 ** 20, interval: 5000, slo: 300 },
			]
			$mol_assert_equal( $bog_bazabench_digest.summary( $bog_bazabench_digest.split( chat, [ 'limit' ] ) ), [
				'Один мастер держит 100 диалогов, каждый участник пишет раз в 5 с: p95 текста 120 мс при пороге 300 мс. Эталон на 1 диалоге: 40 мс.',
				'Фото p95 700 мс, самый занятый мастер использует 0,8 ядра, при 200 диалогах p95 текста 450 мс.',
				'На каждой ступени один клиент заливал файл 100 МБ, он дошёл за 4,2 с. Задержки текста выше — с этой загрузкой.',
			] )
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

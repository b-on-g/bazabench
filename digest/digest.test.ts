namespace $ {

	const scenarios = [ 'delivery', 'slot', 'failover', 'stall' ]

	const lines = [
		{ phase: 'meta', scenarios },
		{ scenario: 'delivery', phase: 'round', round: 0, write: 7, delivery: 360 },
		{ scenario: 'delivery', phase: 'round', round: 1, write: 5, delivery: 22 },
		{ scenario: 'delivery', phase: 'round', round: 2, write: 4, delivery: 44 },
		{ scenario: 'delivery', phase: 'summary', count: 2, median: 22, p95: 44, max: 44 },
		{ scenario: 'slot', phase: 'summary', clients: 10, slots: 3, decision: { median: 483, p95: 631, max: 700 }, booked: 3, consistent: true, forge: { local: 'accepted', visible: 0 } },
		{ scenario: 'slot', phase: 'stats', masters: { h0: { cpu_s: 1.5, memory_mb: 100, peak_mb: 120, disk_kb: 40 }, h1: { cpu_s: 0.5, memory_mb: 90, peak_mb: 130, disk_kb: 10 } } },
		{ scenario: 'failover', phase: 'baseline', ok: true },
		{ scenario: 'failover', phase: 'peer_down', master: 'm1', writes: 20, switch: { median: 1039, p95: 1040 }, complete: { median: 22, p95: 23 }, lost: 0 },
		{ scenario: 'failover', phase: 'root_down', master: 'm0', writes: 20, switch: { median: 1028, p95: 1061 }, complete: { median: 18, p95: 24 }, lost: 0 },
		{ scenario: 'failover', phase: 'rejoin', master: 'm0', values: 41, limit: 20000, ms: null, lost: true },
		{ scenario: 'slot', phase: 'summary', clients: 6, slots: 6, decision: { median: 262 }, booked: 6, consistent: true, forge: { local: 'no loser', visible: 0 } },
		{ scenario: 'delivery', phase: 'summary', median: 22, p95: 22 },
		{ scenario: 'stall', phase: 'round', round: 0, slot: 'ok', delivery: 'ok', unanswered: [] },
		{ scenario: 'slot', phase: 'summary', clients: 6, slots: 6, decision: { median: 335 }, booked: 6, consistent: true, forge: { local: 'no loser', visible: 0 } },
		{ scenario: 'stall', phase: 'round', round: 1, slot: 'timeout', delivery: 'timeout', unanswered: [ { master: 'm0' }, { master: 'm0' } ] },
		{ scenario: 'stall', phase: 'summary', rounds: 2, clients: 6, broken: 1, stalled: 1, both: 1 },
		{ scenario: 'suite', phase: 'stats', masters: { h0: { cpu_s: 10, memory_mb: 200, peak_mb: 210, disk_kb: 400 }, h1: { cpu_s: 4, memory_mb: 150, peak_mb: 160, disk_kb: 300 } } },
	]

	function section( scenario: string ) {
		return $bog_bazabench_digest.split( lines, scenarios ).find( one => one.scenario === scenario )!
	}

	$mol_test({

		'nested slot and delivery after failover belong to stall'() {
			const sizes = $bog_bazabench_digest.split( lines, scenarios ).map( one => one.lines.length )
			$mol_assert_equal( sizes.join( ',' ), '4,2,4,6' )
			$mol_assert_equal( section( 'stall' ).lines[0].scenario, 'slot' )
		},

		'stats of whole suite stay out of sections'() {
			const all = $bog_bazabench_digest.split( lines, scenarios ).flatMap( one => one.lines )
			$mol_assert_equal( all.some( line => line.scenario === 'suite' ), false )
		},

		'delivery chart skips cold round and its note tells the worst one'() {
			const [ chart, write ] = $bog_bazabench_digest.figures( section( 'delivery' ) )
			$mol_assert_equal( chart.series[0].values.join( ',' ), '22,44' )
			$mol_assert_equal( chart.labels.join( ',' ), '2,3' )
			$mol_assert_equal( chart.note, 'Худший круг 3 занял 44 мс, в 2 раза дольше медианы. Первый, холодный круг на графике не показан.' )
			$mol_assert_equal( write.series[0].values.join( ',' ), '5,4' )
		},

		'summary mentions slow cold delivery once'() {
			const summary = $bog_bazabench_digest.summary( $bog_bazabench_digest.split( lines, scenarios ) )
			$mol_assert_equal( summary[0], 'Запись доходит до клиента на другом мастере за 22 мс в медиане, p95 44 мс. Первая запись после подключения шла 360 мс.' )
		},

		'summary collects problems of Baza into one item'() {
			const summary = $bog_bazabench_digest.summary( $bog_bazabench_digest.split( lines, scenarios ) )
			$mol_assert_equal( summary.length, 4 )
			$mol_assert_equal( summary[3], 'Найдены проблемы: вернувшийся корневой мастер не отдал новому клиенту 41 значение за 20\u00a0000 мс; пересылка между мастерами зависла в 1 из 2 раундов, неотвеченные грани совпали со сломанными в 1.' )
		},

		'slot chart shows median, p95 and maximum of own summary'() {
			const [ chart ] = $bog_bazabench_digest.figures( section( 'slot' ) )
			$mol_assert_equal( chart.series[0].values.join( ',' ), '483,631,700' )
			$mol_assert_equal( chart.note, 'На 3 слота претендовали 10 клиентов, дольше всех ждали 700 мс. Расписание у всех клиентов одинаковое.' )
		},

		'stall chart marks broken rounds next to unanswered faces'() {
			const [ chart ] = $bog_bazabench_digest.figures( section( 'stall' ) )
			$mol_assert_equal( chart.series.map( one => one.values.join( ',' ) ).join( ' | ' ), '0,1 | 0,2' )
			$mol_assert_equal( chart.note, 'Раунд 2: сломан, 2 неотвеченные грани на m0. Целых раундов без граней: 1 из 2.' )
		},

		'failover rejoin goes to facts with agreed plural'() {
			$mol_assert_equal( $bog_bazabench_digest.facts( section( 'failover' ) ).join( '\n' ), 'Вернувшийся корень m0 не отдал новому клиенту 41 значение за 20\u00a0000 мс.' )
		},

		'duplicated errors are told once'() {
			const section = { scenario: 'catalog', lines: [
				{ scenario: 'catalog', phase: 'fill', items: 100, ms: 240 },
				{ scenario: 'catalog', phase: 'error', message: 'timeout' },
				{ scenario: 'catalog', phase: 'error', message: 'timeout' },
			] }
			$mol_assert_equal( $bog_bazabench_digest.facts( section ).join( '\n' ), 'Сценарий не прошёл: timeout.\nАвтор заполнил каталог из 100 товаров за 240 мс.' )
			$mol_assert_equal( $bog_bazabench_digest.figures( section ).length, 0 )
			$mol_assert_equal( $bog_bazabench_digest.summary([ section ]).join( '\n' ), 'Найдены проблемы: сценарий «Каталог» не прошёл: timeout.' )
		},

		'offline convergence is compared with online one'() {
			const note = ( offline: number )=> $bog_bazabench_digest.figures({ scenario: 'collab', lines: [
				{ scenario: 'collab', phase: 'offline', away: 2, converge: { median: offline, p95: offline }, leaked: 0 },
				{ scenario: 'collab', phase: 'summary', members: 5, converge: { median: 274, p95: 338 } },
			] })[0].note.split( ', p95' )[0]
			$mol_assert_equal( note( 12495 ), 'После возврата 2 офлайн-участников правки сходятся в 45,6 раза дольше, чем онлайн' )
			$mol_assert_equal( note( 280 ), 'После возврата 2 офлайн-участников правки сходятся за то же время, что и онлайн' )
		},

		'cost prefers suite totals over sum of scenarios'() {
			const [ cpu, memory, disk ] = $bog_bazabench_digest.cost( lines, scenarios )
			$mol_assert_equal( cpu.labels.join( ',' ), 'h0,h1' )
			$mol_assert_equal( cpu.series[0].values.join( ',' ), '10,4' )
			$mol_assert_equal( cpu.note, 'За весь прогон мастера потратили 14 с CPU. Больше всех h0: 10 с, меньше всех h1: 4 с.' )
			$mol_assert_equal( memory.series[1].values.join( ',' ), '210,160' )
			$mol_assert_equal( disk.series[0].values.join( ',' ), '400,300' )
		},

		'cost is empty without stats'() {
			$mol_assert_equal( $bog_bazabench_digest.cost( lines.filter( line => line.phase !== 'stats' ), scenarios ).length, 0 )
		},

		'versus chart is a ratio of times with the worst one in note'() {
			const mine = $bog_bazabench_digest.metrics( lines, scenarios )
			const other = mine.map( one => ({ ... one, value: one.key === 'delivery.median' ? 11 : one.value }) )
			const chart = $bog_bazabench_digest.versus( mine, other )!
			$mol_assert_equal( chart.series[0].values[0], 2 )
			$mol_assert_equal( chart.labels[0], 'доставка' )
			$mol_assert_equal( chart.note.split( '. ' )[0], 'Дольше в этом прогоне 1 из 5 метрик' )
			$mol_assert_equal( chart.note.split( '. ' )[1], 'Сильнее всего выросла метрика «доставка»: 22 мс против 11 мс, в 2 раза.' )
		},

		'versus without common metrics gives nothing'() {
			$mol_assert_equal( $bog_bazabench_digest.versus( [], [] ), null )
		},

		'metrics take slot from its own section only'() {
			const metrics = $bog_bazabench_digest.metrics( lines, scenarios )
			$mol_assert_equal( metrics.find( one => one.key === 'slot.decision' )!.value, 483 )
			$mol_assert_equal( metrics.find( one => one.key === 'slot.cpu' )!.value, 2 )
			$mol_assert_equal( metrics.find( one => one.key === 'stall.broken' )!.value, 1 )
		},

		'diff tells direction of change'() {
			const metric = { key: 'a', title: 'a', short: 'a', value: 30, unit: 'мс', lower: true }
			$mol_assert_equal( $bog_bazabench_digest.diff( metric, { ... metric, value: 20 } ), '+10 мс (+50%), хуже' )
			$mol_assert_equal( $bog_bazabench_digest.diff( { ... metric, lower: false }, { ... metric, value: 20 } ), '+10 мс (+50%), лучше' )
			$mol_assert_equal( $bog_bazabench_digest.diff( metric, metric ), 'без изменений' )
		},

	})

}

namespace $ {

	const scenarios = [ 'delivery', 'slot', 'failover', 'stall' ]

	const lines = [
		{ phase: 'meta', scenarios },
		{ scenario: 'delivery', phase: 'round', round: 0, write: 7, delivery: 36 },
		{ scenario: 'delivery', phase: 'round', round: 1, write: 5, delivery: 22 },
		{ scenario: 'delivery', phase: 'summary', count: 1, median: 19, p95: 30, max: 30 },
		{ scenario: 'slot', phase: 'summary', clients: 10, slots: 3, decision: { median: 483, p95: 631, max: 631 }, booked: 3, consistent: true, forge: { local: 'accepted', visible: 0 } },
		{ scenario: 'slot', phase: 'stats', masters: { h0: { cpu_s: 1.5, memory_mb: 100, peak_mb: 120, disk_kb: 40 }, h1: { cpu_s: 0.5, memory_mb: 90, peak_mb: 130, disk_kb: 10 } } },
		{ scenario: 'failover', phase: 'baseline', ok: true },
		{ scenario: 'failover', phase: 'peer_down', master: 'm1', writes: 20, switch: { median: 1039, p95: 1040 }, complete: { median: 22, p95: 23 }, lost: 0 },
		{ scenario: 'failover', phase: 'root_down', master: 'm0', writes: 20, switch: { median: 1028, p95: 1061 }, complete: { median: 18, p95: 24 }, lost: 0 },
		{ scenario: 'failover', phase: 'rejoin', master: 'm0', values: 41, ms: null, lost: true },
		{ scenario: 'slot', phase: 'summary', clients: 6, slots: 6, decision: { median: 262 }, booked: 6, consistent: true, forge: { local: 'no loser', visible: 0 } },
		{ scenario: 'delivery', phase: 'summary', median: 22, p95: 22 },
		{ scenario: 'stall', phase: 'round', round: 0, slot: 'ok', delivery: 'ok', unanswered: [] },
		{ scenario: 'slot', phase: 'summary', clients: 6, slots: 6, decision: { median: 335 }, booked: 6, consistent: true, forge: { local: 'no loser', visible: 0 } },
		{ scenario: 'stall', phase: 'round', round: 1, slot: 'timeout', delivery: 'timeout', unanswered: [ { master: 'm0' }, { master: 'm0' } ] },
		{ scenario: 'stall', phase: 'summary', rounds: 2, clients: 6, broken: 1, stalled: 1, both: 1 },
	]

	function section( scenario: string ) {
		return $bog_bazabench_digest.split( lines, scenarios ).find( one => one.scenario === scenario )!
	}

	$mol_test({

		'nested slot and delivery after failover belong to stall'() {
			const sizes = $bog_bazabench_digest.split( lines, scenarios ).map( one => one.lines.length )
			$mol_assert_equal( sizes.join( ',' ), '3,2,4,6' )
			$mol_assert_equal( section( 'stall' ).lines[0].scenario, 'slot' )
		},

		'brief of delivery is median and p95 of summary'() {
			$mol_assert_equal( $bog_bazabench_digest.brief( section( 'delivery' ) ).join( '\n' ), 'Доставка между мастерами: медиана 19 мс, p95 30 мс.' )
		},

		'brief of failover tells isolated root'() {
			$mol_assert_equal(
				$bog_bazabench_digest.brief( section( 'failover' ) )[1],
				'Вернувшийся корневой мастер остаётся изолированным: новый клиент на нём не получил 41 значений.',
			)
		},

		'brief of slot ends with cost of masters'() {
			$mol_assert_equal(
				$bog_bazabench_digest.brief( section( 'slot' ) )[1],
				'Цена мастеров (slot, 2 шт.): CPU 2 с, память до 100 МБ, пик 130 МБ, диск +50 КБ.',
			)
		},

		'detail of stall lists broken round and nested medians'() {
			$mol_assert_equal( $bog_bazabench_digest.detail( section( 'stall' ) ).join( '\n' ), [
				'Раунд 1: слот не прошёл, доставка не прошла, неотвеченных граней 2 (мастера: m0).',
				'Вложенная запись на слот в 2 целых раундах: решение за 335 мс (медиана медиан).',
				'Вложенная доставка в 1 целых раундах: 22 мс (медиана медиан).',
			].join( '\n' ) )
		},

		'detail does not repeat brief'() {
			for( const scenario of scenarios ) {
				const brief = $bog_bazabench_digest.brief( section( scenario ) )
				for( const note of $bog_bazabench_digest.detail( section( scenario ) ) ) {
					$mol_assert_equal( brief.includes( note ), false )
				}
			}
		},

		'metrics take slot from its own section only'() {
			const metrics = $bog_bazabench_digest.metrics( lines, scenarios )
			$mol_assert_equal( metrics.find( one => one.key === 'slot.decision' )!.value, 483 )
			$mol_assert_equal( metrics.find( one => one.key === 'slot.cpu' )!.value, 2 )
			$mol_assert_equal( metrics.find( one => one.key === 'stall.broken' )!.value, 1 )
		},

		'diff tells direction of change'() {
			const metric = { key: 'a', title: 'a', value: 30, unit: 'мс', lower: true }
			$mol_assert_equal( $bog_bazabench_digest.diff( metric, { ... metric, value: 20 } ), '+10 мс (+50%), хуже' )
			$mol_assert_equal( $bog_bazabench_digest.diff( { ... metric, lower: false }, { ... metric, value: 20 } ), '+10 мс (+50%), лучше' )
			$mol_assert_equal( $bog_bazabench_digest.diff( metric, metric ), 'без изменений' )
		},

	})

}

namespace $ {

	$mol_test({

		'domains, masters and netem per host'() {
			const inventory = $bog_bazabench_inventory({
				name: 'bench',
				hosts: [
					{ name: 'a', ip: '1.1.1.1' },
					{ name: 'b', ip: '2.2.2.2', netem: 'delay 100ms' },
				],
			})
			$mol_assert_equal( inventory, { all: { children: {
				masters: { hosts: {
					a: { ansible_host: '1.1.1.1', baza_domain: 'bench-a.1.1.1.1.ip.giper.dev', baza_masters: '', baza_tag: 'master' },
					b: { ansible_host: '2.2.2.2', baza_domain: 'bench-b.2.2.2.2.ip.giper.dev', baza_masters: 'https://bench-a.1.1.1.1.ip.giper.dev/', baza_tag: 'master', netem: 'delay 100ms' },
				} },
				gens: { hosts: {} },
			} } } )
		},

		'ssh user goes to ansible_user'() {
			const inventory = $bog_bazabench_inventory({ name: 'bench', hosts: [ { name: 'a', ip: '1.1.1.1', user: 'ubuntu' } ] })
			$mol_assert_equal( ( inventory.all.children.masters.hosts.a as Record< string, unknown > ).ansible_user, 'ubuntu' )
		},

		'tag pins image for every host'() {
			const inventory = $bog_bazabench_inventory({ name: 'bench', tag: 'sha-2e6100b', hosts: [ { name: 'a', ip: '1.1.1.1' } ] })
			$mol_assert_equal( inventory.all.children.masters.hosts.a.baza_tag, 'sha-2e6100b' )
		},

		'generators get index, switched off masters drop out of topology'() {
			const inventory = $bog_bazabench_inventory({
				name: 'bench',
				jump: 'me@hop',
				hosts: [
					{ name: 'a', ip: '1.1.1.1' },
					{ name: 'b', ip: '2.2.2.2', off: true },
					{ name: 'c', ip: '3.3.3.3' },
					{ name: 'g', ip: '4.4.4.4', role: 'gen', jump: 'me@pub' },
				],
			})
			$mol_assert_equal( inventory.all.vars, { ansible_ssh_common_args: '-o ProxyJump=me@hop' } )
			$mol_assert_equal( inventory.all.children.masters.hosts.b.baza_masters, '' )
			$mol_assert_equal( inventory.all.children.masters.hosts.b.baza_on, false )
			$mol_assert_equal( inventory.all.children.masters.hosts.c.baza_masters, 'https://bench-a.1.1.1.1.ip.giper.dev/' )
			$mol_assert_equal( inventory.all.children.gens.hosts, { g: { ansible_host: '4.4.4.4', ansible_ssh_common_args: '-o ProxyJump=me@pub', gen_index: 0 } } )
		},

		'names must fit domain'() {
			$mol_assert_fail( ()=> $bog_bazabench_inventory({ name: 'Bench', hosts: [] }), 'Имя «Bench» не годится для домена' )
			$mol_assert_fail( ()=> $bog_bazabench_inventory({ name: 'bench', hosts: [ { name: 'a_1', ip: '1.1.1.1' } ] }), 'Имя «a_1» не годится для домена' )
		},

	})

}

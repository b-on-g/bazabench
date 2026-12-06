namespace $ {

	export type $bog_bazabench_inventory_stand = {
		name: string
		tag?: string
		jump?: string
		hosts: readonly {
			name: string
			ip: string
			user?: string
			upstream?: readonly string[]
			netem?: string
			role?: 'master' | 'gen'
			off?: boolean
			jump?: string
		}[]
	}

	export function $bog_bazabench_inventory_domain( stand: $bog_bazabench_inventory_stand, host: $bog_bazabench_inventory_stand['hosts'][number] ) {
		return `${ stand.name }-${ host.name }.${ host.ip }.ip.giper.dev`
	}

	export function $bog_bazabench_inventory( stand: $bog_bazabench_inventory_stand ) {

		for( const name of [ stand.name, ... stand.hosts.map( host => host.name ) ] ) {
			if( !/^[a-z0-9-]+$/.test( name ) ) $mol_fail( new Error( `Имя «${ name }» не годится для домена` ) )
		}

		const domain = ( host: $bog_bazabench_inventory_stand['hosts'][number] )=> $bog_bazabench_inventory_domain( stand, host )
		const masters_all = stand.hosts.filter( host => host.role !== 'gen' )
		const gens = stand.hosts.filter( host => host.role === 'gen' )

		const masters = $bog_bazabench_topology( masters_all.filter( host => !host.off ).map( host => ({
			name: host.name,
			url: `https://${ domain( host ) }/`,
			upstream: host.upstream,
		}) ) )

		const ssh = ( host: $bog_bazabench_inventory_stand['hosts'][number] )=> ({
			ansible_host: host.ip,
			... host.user ? { ansible_user: host.user } : {},
			... host.jump ? { ansible_ssh_common_args: `-o ProxyJump=${ host.jump }` } : {},
		})

		const master_hosts = Object.fromEntries( masters_all.map( host => [ host.name, {
			... ssh( host ),
			baza_domain: domain( host ),
			baza_masters: masters.get( host.name )?.join( ',' ) ?? '',
			baza_tag: stand.tag ?? 'master',
			... host.off ? { baza_on: false } : {},
			... host.netem ? { netem: host.netem } : {},
		} ] ) )

		const gen_hosts = Object.fromEntries( gens.map( ( host, index )=> [ host.name, { ... ssh( host ), gen_index: index } ] ) )

		return { all: {
			... stand.jump ? { vars: { ansible_ssh_common_args: `-o ProxyJump=${ stand.jump }` } } : {},
			children: {
				masters: { hosts: master_hosts },
				gens: { hosts: gen_hosts },
			},
		} }
	}

}

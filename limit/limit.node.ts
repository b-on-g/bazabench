namespace $ {

	type Line = Record< string, unknown >

	type Poll = {
		lines: $bog_bazabench_limit_gen_step[][]
		done: boolean[]
	}

	function seconds( time: string ) {
		const [ days, clock ] = time.includes( '-' ) ? time.split( '-' ) : [ '0', time ]
		return clock.split( ':' ).reverse().reduce( ( sum, part, index )=> sum + Number( part ) * 60 ** index, Number( days ) * 86400 )
	}

	function parse( text: string ) {
		return text.split( '\n' ).filter( line => line.startsWith( '{' ) ).map( line => JSON.parse( line ) as Line )
	}

	export class $bog_bazabench_limit extends $bog_bazabench_scenario {

		sizes() {
			return this.arg( 'sizes', '1,2,4,8' ).split( ',' ).map( Number )
		}

		shapes() {
			return this.arg( 'shapes', 'star,tree' ).split( ',' ) as $bog_bazabench_topology_kind[]
		}

		branch() {
			return this.num( 'branch', 2 )
		}

		profile() {
			return $bog_bazabench_limit_profile( this.arg( 'profile', 'limit' ) )
		}

		steps() {
			return this.arg( 'steps', this.profile().steps ).split( ',' ).map( Number )
		}

		hold() {
			return this.num( 'hold', 30000 )
		}

		slo() {
			return this.num( 'slo', this.profile().slo )
		}

		cpu_limit() {
			return this.num( 'cpu', .9 )
		}

		place() {
			if( this.$.$mol_state_arg.value( 'local' ) !== null ) return 'local'
			return $node.fs.existsSync( this.stand_file( 'stand.json' ) ) ? 'servers' : 'local'
		}

		lead() {
			return this.num( 'lead', this.place() === 'servers' ? 60000 : 20000 )
		}

		poll_every() {
			return this.num( 'poll', this.place() === 'servers' ? 10000 : 5000 )
		}

		inventory() {
			return null
		}

		@ $mol_mem
		stand() {
			return JSON.parse( $node.fs.readFileSync( this.stand_file( 'stand.json' ), 'utf8' ) ) as $bog_bazabench_inventory_stand
		}

		master_hosts(): $bog_bazabench_inventory_stand[ 'hosts' ] {
			if( this.place() === 'local' ) return Array.from( { length: Math.max( ... this.sizes() ) }, ( _, index )=> ({ name: 'm' + index, ip: '127.0.0.1' }) )
			return this.stand().hosts.filter( host => host.role !== 'gen' )
		}

		gens_here() {
			return this.place() === 'local' || this.$.$mol_state_arg.value( 'gens' ) !== null
		}

		gen_count() {
			if( this.gens_here() ) return this.num( 'gens', 2 )
			return this.stand().hosts.filter( host => host.role === 'gen' ).length
		}

		masters() {
			if( this.place() === 'local' ) return $bog_bazabench_local_hosts( this.master_hosts().length, this.num( 'port', 9100 ) ).map( host => host.url )
			return this.master_hosts().map( host => `https://${ $bog_bazabench_inventory_domain( this.stand(), host ) }/` )
		}

		configs() {
			const most = this.master_hosts().length
			return this.sizes().filter( size => size <= most ).flatMap( size => size > 2 ? this.shapes().map( shape => [ size, shape ] as const ) : [ [ size, 'star' ] as const ] )
		}

		@ $mol_mem
		Journal() {
			$mol_wire_solid()
			const out = this.arg( 'out', 'bog/bazabench/reports' )
			return $bog_bazabench_journal.make({
				dir: ()=> out === '-' ? '' : out,
				meta: ()=> ({
					label: 'limit',
					baza: this.baza(),
					place: this.place(),
					masters: this.masters(),
					gens: this.gen_count(),
					scenarios: [ 'limit' ],
					args: process.argv.slice( 3 ),
					machine: this.machine(),
				}),
			})
		}

		@ $mol_mem
		stamp() {
			$mol_wire_solid()
			return new Date().toISOString().replace( /[:.]/g, '-' )
		}

		run_id( size: number, shape: string ) {
			return `${ this.stamp() }-${ size }-${ shape }`
		}

		run_dir( run: string ) {
			return this.stand_file( `limit/${ run }` )
		}

		@ $mol_mem_key
		Stand( run: string ) {
			$mol_wire_solid()
			const [ size, shape ] = run.split( '-' ).slice( -2 )
			return new $bog_bazabench_stand( Number( size ), this.num( 'port', 9100 ), process.cwd(), shape as $bog_bazabench_topology_kind, this.branch(), false )
		}

		inventory_file( run: string ) {
			return $node.path.join( this.run_dir( run ), 'inventory.json' )
		}

		@ $mol_action
		deploy( run: string, size: number, shape: $bog_bazabench_topology_kind ) {

			$node.fs.mkdirSync( this.run_dir( run ), { recursive: true } )
			if( this.place() === 'local' ) return this.Stand( run ).urls()

			const all = this.master_hosts()
			const active = $bog_bazabench_topology_shape( all.slice( 0, size ), shape, this.branch() )
			const stand = {
				... this.stand(),
				hosts: [
					... active,
					... all.slice( size ).map( host => ({ ... host, off: true }) ),
					... this.stand().hosts.filter( host => host.role === 'gen' ),
				],
			}

			$node.fs.writeFileSync( this.inventory_file( run ), JSON.stringify( $bog_bazabench_inventory( stand ), null, '\t' ) )
			$bog_bazabench_ansible([ '-i', this.inventory_file( run ), $bog_bazabench_ansible_playbook( 'shape.yml' ) ])

			return this.masters().slice( 0, size )
		}

		load_args( urls: readonly string[], shape: string, at: number ) {
			const given = [ 'warm', 'interval', 'writers', 'per_land', 'mode', 'every', 'bytes', 'bytes_min', 'photo_every', 'photo', 'photo_min', 'heavy', 'profile' ].flatMap( name => {
				const value = this.$.$mol_state_arg.value( name )
				return value === null ? [] : [ `${ name }=${ value }` ]
			} )
			return [
				`masters=${ urls.join( ',' ) }`,
				`shape=${ shape }`,
				`branch=${ this.branch() }`,
				`gens=${ this.gen_count() }`,
				`at=${ at }`,
				`baza=${ this.baza() }`,
				`steps=${ this.steps().join( ',' ) }`,
				`hold=${ this.hold() }`,
				`slo=${ this.slo() }`,
				... given,
			]
		}

		gen_out( run: string, gen: number ) {
			return $node.path.join( this.run_dir( run ), 'g' + gen )
		}

		@ $mol_mem_key
		Gen( key: string ) {
			$mol_wire_solid()
			const { run, gen, args } = JSON.parse( key ) as { run: string, gen: number, args: string[] }
			const kid = $node.child_process.spawn( process.execPath, [
				process.argv[1], 'load', ... args, `gen=${ gen }`, `first=${ gen * 100 }`, `out=${ this.gen_out( run, gen ) }`,
			], { cwd: process.cwd(), stdio: [ 'ignore', 'ignore', 'inherit' ] } )
			process.on( 'exit', ()=> kid.kill() )
			return kid
		}

		readonly launched = new Map< string, string[] >()

		@ $mol_action
		launch( run: string, urls: readonly string[], shape: string ) {

			const at = $mol_wire_sync( Date ).now() + this.lead()
			const args = this.load_args( urls, shape, at )

			if( this.gens_here() ) {
				const keys = Array.from( { length: this.gen_count() }, ( _, gen )=> JSON.stringify({ run, gen, args }) )
				this.launched.set( run, keys )
				for( const key of keys ) this.Gen( key )
				return at
			}

			$bog_bazabench_ansible([
				'-i', this.inventory_file( run ), $bog_bazabench_ansible_playbook( 'load.yml' ),
				'-e', JSON.stringify({ run, args: args.join( ' ' ) }),
			])
			return at
		}

		readonly snaps = new Map< string, Record< string, $bog_bazabench_limit_snap[] > >()

		snaps_of( run: string ) {
			if( !this.snaps.has( run ) ) this.snaps.set( run, {} )
			return this.snaps.get( run )!
		}

		snap_local( run: string ) {
			const stand = this.Stand( run )
			return Object.fromEntries( stand.kids.flatMap( ( kid, index )=> {
				const ps = $mol_run_spawn_sync( 'ps', [ '-o', 'time=,rss=', '-p', String( kid.pid ) ], { encoding: 'utf8' } )
				const [ time, rss ] = String( ps.stdout ).trim().split( /\s+/ )
				if( !time ) return []
				return [[ stand.hosts[ index ].name, {
					at: Date.now(),
					cpu_usec: seconds( time ) * 1e6,
					memory: Number( rss ) * 1024,
					cores: $node.os.cpus().length,
					ram_kb: Math.round( $node.os.totalmem() / 1024 ),
				} ]]
			} ) ) as Record< string, $bog_bazabench_limit_snap >
		}

		gen_text_local( run: string, gen: number ) {
			const dir = this.gen_out( run, gen )
			if( !$node.fs.existsSync( dir ) ) return ''
			return $node.fs.readdirSync( dir ).filter( name => name.endsWith( '.jsonl' ) ).map( name => $node.fs.readFileSync( $node.path.join( dir, name ), 'utf8' ) ).join( '\n' )
		}

		@ $mol_action
		poll( run: string, round: number ): Poll {

			const texts = [] as string[]
			const found = {} as Record< string, $bog_bazabench_limit_snap[] >

			if( this.gens_here() ) {
				for( let gen = 0; gen < this.gen_count(); ++ gen ) texts.push( this.gen_text_local( run, gen ) )
			}

			if( this.place() === 'local' ) {
				for( const [ host, snap ] of Object.entries( this.snap_local( run ) ) ) found[ host ] = [ snap ]
			} else {
				const dir = $node.path.join( this.run_dir( run ), 'poll', String( round ) )
				$node.fs.mkdirSync( dir, { recursive: true } )
				$bog_bazabench_ansible( [ '-i', this.inventory_file( run ), $bog_bazabench_ansible_playbook( 'poll.yml' ), '-e', JSON.stringify({ run, dir }) ], false, true )
				const gens = this.stand().hosts.filter( host => host.role === 'gen' )
				for( const name of $node.fs.readdirSync( dir ) ) {
					if( !name.endsWith( '.stats.jsonl' ) ) continue
					found[ name.replace( '.stats.jsonl', '' ) ] = $node.fs.readFileSync( $node.path.join( dir, name ), 'utf8' ).split( '\n' ).flatMap( line => {
						try {
							const snap = JSON.parse( line ) as $bog_bazabench_limit_snap
							return typeof snap.cpu_usec === 'number' ? [ snap ] : []
						} catch {
							return []
						}
					} )
				}
				if( !this.gens_here() ) for( const host of gens ) {
					const file = $node.path.join( dir, host.name + '.jsonl' )
					texts.push( $node.fs.existsSync( file ) ? $node.fs.readFileSync( file, 'utf8' ) : '' )
				}
			}

			const snaps = this.snaps_of( run )
			for( const [ host, list ] of Object.entries( found ) ) {
				const known = snaps[ host ] ??= []
				const last = known.at( -1 )?.at ?? 0
				known.push( ... list.filter( snap => snap.at > last ) )
			}

			const lines = texts.map( parse )
			return {
				lines: lines.map( list => list.filter( line => line.phase === 'step' ) as unknown as $bog_bazabench_limit_gen_step[] ),
				done: lines.map( list => list.some( line => line.phase === 'summary' || line.phase === 'error' ) ),
			}
		}

		@ $mol_action
		halt_gens( run: string, kill: boolean ) {
			if( this.gens_here() ) {
				for( let gen = 0; gen < this.gen_count(); ++ gen ) {
					$node.fs.mkdirSync( this.gen_out( run, gen ), { recursive: true } )
					$node.fs.writeFileSync( $node.path.join( this.gen_out( run, gen ), 'stop' ), '' )
				}
				if( kill ) for( const key of this.launched.get( run ) ?? [] ) this.Gen( key ).kill()
				return null
			}
			$bog_bazabench_ansible( [ '-i', this.inventory_file( run ), $bog_bazabench_ansible_playbook( 'halt.yml' ), '-e', JSON.stringify({ run, kill }) ], false, true )
			return null
		}

		merge_options( size: number ) {
			return { masters: size, slo: this.slo(), cpu: this.cpu_limit(), root: this.master_hosts()[0].name }
		}

		@ $mol_action
		watch( run: string, size: number, at: number ) {

			const limit = at + this.steps().length * this.hold() + 120000
			let halted = false

			for( let round = 0; ; ++ round ) {

				const polled = this.poll( run, round )
				const steps = $bog_bazabench_limit_merge( polled.lines, this.snaps_of( run ), this.merge_options( size ) )

				if( !halted && steps.some( step => step.verdict !== 'ok' ) ) {
					this.halt_gens( run, false )
					halted = true
				}

				if( polled.done.every( Boolean ) ) return polled

				const now = $mol_wire_sync( Date ).now()
				if( now > limit ) {
					this.halt_gens( run, true )
					return polled
				}

				this.$.$mol_wait_timeout( this.poll_every() )
			}

		}

		@ $mol_action
		publish( size: number, shape: string, polled: Poll ) {

			const run = this.run_id( size, shape )
			const steps = $bog_bazabench_limit_merge( polled.lines, this.snaps_of( run ), this.merge_options( size ) )
			const bytes = this.num( 'bytes', this.profile().bytes )
			const profile = this.arg( 'profile', 'limit' )
			const interval = this.num( 'interval', this.profile().interval )
			const heavy = this.num( 'heavy', 0 )
			for( const step of steps ) this.report( 'step', { shape, profile, bytes, heavy, interval, ... step } )

			const capacity = $bog_bazabench_limit_capacity( steps, this.master_hosts()[0].name )
			this.report( 'capacity', {
				shape,
				profile,
				bytes,
				heavy,
				interval,
				... capacity,
				slo: this.slo(),
				steps: steps.length,
				gens: this.gen_count(),
				unfinished: polled.done.filter( done => !done ).length,
				stalled: size > 1 && steps.some( step => !Object.keys( step.hops ).some( key => key !== '0' ) ),
			} )
			return capacity
		}

		@ $mol_action
		free( run: string ) {
			if( this.place() !== 'local' ) return
			const stand = this.Stand( run )
			stand.destructor()
			for( let round = 0; round < 20 || stand.kids.some( ( _, index )=> stand.alive( index ) ); ++ round ) this.$.$mol_wait_timeout( 50 )
		}

		@ $mol_action
		failed( size: number, shape: string, message: string ) {
			this.report( 'error', { masters: size, shape, message } )
		}

		@ $mol_action
		config( size: number, shape: $bog_bazabench_topology_kind ) {

			const run = this.run_id( size, shape )
			try {
				const urls = this.deploy( run, size, shape )
				const at = this.launch( run, urls, shape )
				this.publish( size, shape, this.watch( run, size, at ) )
			} catch( error: any ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				this.failed( size, shape, String( error?.message ?? error ) )
			}

			this.free( run )
		}

		@ $mol_action
		run() {
			if( !this.gen_count() ) $mol_fail( new Error( 'Нет генераторов нагрузки: up … gen=2 или gens=2 локально' ) )
			this.Journal().file()
			for( const [ size, shape ] of this.configs() ) this.config( size, shape )
		}

	}

}

namespace $ {

	export function $bog_bazabench_report( line: object ) {
		process.stdout.write( JSON.stringify( line ) + '\n' )
	}

	export class $bog_bazabench_scenario extends $mol_object {

		arg( name: string, fallback?: string ) {
			return this.$.$mol_state_arg.value( name ) ?? fallback ?? $mol_fail( new Error( `Нужен ${ name }=…` ) )
		}

		num( name: string, fallback: number ) {
			return Number( this.arg( name, String( fallback ) ) )
		}

		masters() {
			return this.arg( 'masters' ).split( ',' ) as readonly string[]
		}

		kind() {
			return this.arg( 'client', 'node' ) as $bog_bazabench_client_kind
		}

		name() {
			return String( this.constructor ).replace( /^\$bog_bazabench_/, '' )
		}

		tags() {
			return {} as object
		}

		master_of( index: number ) {
			return this.masters()[ index % this.masters().length ]
		}

		fallback( index: number ) {
			return [] as readonly string[]
		}

		@ $mol_mem_key
		Client( index: number ) {
			return $bog_bazabench_client_remote_make( this.kind(), this.master_of( index ), index, this.fallback( index ) )
		}

		@ $mol_mem_key
		Node( index: number ) {
			return $bog_bazabench_client_remote_make( 'node', this.master_of( index ), index, this.fallback( index ) )
		}

		baza() {
			const given = this.$.$mol_state_arg.value( 'baza' )
			if( given ) return given
			const git = $mol_run_spawn_sync( 'git', [ 'rev-parse', '--short', 'HEAD' ], { cwd: $node.path.resolve( 'giper/baza' ) } )
			return git.status === 0 ? String( git.stdout ).trim() : 'unknown'
		}

		machine() {
			const cpus = $node.os.cpus()
			return {
				platform: process.platform,
				cpu: cpus[ 0 ]?.model ?? '',
				cores: cpus.length,
				memory: Math.round( $node.os.totalmem() / 2 ** 30 ),
				node: process.version,
			}
		}

		@ $mol_mem
		Journal() {
			$mol_wire_solid()
			const out = this.arg( 'out', 'bog/bazabench/reports' )
			return $bog_bazabench_journal.make({
				dir: ()=> out === '-' ? '' : out,
				meta: ()=> ({ scenario: this.name(), baza: this.baza(), args: process.argv.slice( 3 ), machine: this.machine() }),
			})
		}

		report( phase: string, line: object ) {
			const record = { scenario: this.name(), client: this.kind(), ... this.tags(), phase, ... line }
			$bog_bazabench_report( record )
			this.Journal().write( record )
		}

		@ $mol_action
		snapshot( moment: string ) {

			const inventory = this.$.$mol_state_arg.value( 'stats' )
			if( !inventory ) return null

			const out = $node.path.resolve( '.bazabench', `stats-${ moment }.json` )
			const playbook = $node.path.resolve( 'bog/bazabench/ansible/stats.yml' )
			const done = $mol_run_spawn_sync( 'ansible-playbook', [ '-i', inventory, playbook, '-e', `out=${ out }` ], { encoding: 'utf8' } )
			if( done.status !== 0 ) $mol_fail( new Error( `stats.yml: ${ done.error?.message ?? ( done.stderr || done.stdout ) }` ) )

			return JSON.parse( $node.fs.readFileSync( out, 'utf8' ) ) as Record< string, $bog_bazabench_cost_snapshot >
		}

		@ $mol_action
		go() {
			const before = this.snapshot( 'before' )
			this.run()
			const after = this.snapshot( 'after' )
			if( before && after ) this.report( 'stats', { masters: $bog_bazabench_cost( before, after ) } )
		}

		run(): void {
			$mol_fail( new Error( `${ this.name() } без run` ) )
		}

	}

}

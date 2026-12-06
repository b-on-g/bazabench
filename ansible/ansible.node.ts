namespace $ {

	export function $bog_bazabench_ansible( args: readonly string[], inherit = false, tolerant = false ) {

		const options = {
			encoding: 'utf8' as const,
			stdio: inherit ? 'inherit' as const : 'pipe' as const,
			env: { ... process.env, ANSIBLE_HOST_KEY_CHECKING: 'False', ANSIBLE_SSH_RETRIES: '10', ANSIBLE_TIMEOUT: '30', ANSIBLE_SSH_ARGS: '-o ControlMaster=auto -o ControlPersist=30m -o ServerAliveInterval=15 -o ConnectionAttempts=10 -o ConnectTimeout=20' },
		}

		const native = $mol_run_spawn_sync( 'ansible-playbook', [ ... args ], options )
		const done = native.error ? $mol_run_spawn_sync( 'uvx', [ '--from', 'ansible-core', 'ansible-playbook', ... args ], options ) : native

		if( done.status !== 0 && !tolerant ) $mol_fail( new Error( `ansible-playbook: ${ done.error?.message ?? ( done.stderr || done.stdout || `код ${ done.status }` ) }` ) )
		return done
	}

	export function $bog_bazabench_ansible_playbook( name: string ) {
		return $node.path.resolve( 'bog/bazabench/ansible', name )
	}

}

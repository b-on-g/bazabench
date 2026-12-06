namespace $ {

	export class $bog_bazabench_stand extends $mol_object2 {

		readonly lines = [] as string[]
		readonly hosts: ReturnType< typeof $bog_bazabench_local_hosts >
		readonly topology: ReturnType< typeof $bog_bazabench_topology >
		readonly kids: ReturnType< typeof $bog_bazabench_local_master >[]

		constructor( readonly count: number, readonly port: number, readonly root: string, kind: $bog_bazabench_topology_kind = 'star', branch = 2, readonly verbose = true ) {
			super()
			this.hosts = $bog_bazabench_local_hosts( count, port )
			this.topology = $bog_bazabench_topology( $bog_bazabench_topology_shape( this.hosts, kind, branch ) )
			for( const host of this.hosts ) $node.fs.rmSync( $node.path.join( root, '.bazabench', host.name ), { recursive: true, force: true } )
			this.kids = this.hosts.map( ( _, index )=> this.spawn( index ) )
		}

		spawn( index: number ) {
			const host = this.hosts[ index ]
			return $bog_bazabench_local_master( this.root, host.name, this.port + index, this.topology.get( host.name )!, this.verbose, line => this.lines.push( line ) )
		}

		urls() {
			return this.hosts.map( host => host.url )
		}

		up( index: number ) {
			if( this.alive( index ) ) return
			this.kids[ index ] = this.spawn( index )
		}

		down( index: number ) {
			this.kids[ index ].kill()
		}

		alive( index: number ) {
			const kid = this.kids[ index ]
			return kid.exitCode === null && kid.signalCode === null
		}

		log() {
			return this.lines.join( '\n' )
		}

		destructor() {
			for( const kid of this.kids ) kid.kill()
		}

	}

}

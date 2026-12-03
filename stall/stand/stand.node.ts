namespace $ {

	export class $bog_bazabench_stall_stand extends $mol_object2 {

		readonly lines = [] as string[]
		readonly kids: ReturnType< typeof $bog_bazabench_local >

		constructor( readonly port: number, readonly root: string ) {
			super()
			for( const name of [ 'm0', 'm1', 'm2' ] ) $node.fs.rmSync( $node.path.join( root, '.bazabench', name ), { recursive: true, force: true } )
			this.kids = $bog_bazabench_local( 3, port, root, true, line => this.lines.push( line ) )
		}

		urls() {
			return this.kids.map( ( _, index )=> `http://127.0.0.1:${ this.port + index }/` )
		}

		alive() {
			return this.kids.some( kid => kid.exitCode === null && kid.signalCode === null )
		}

		log() {
			return this.lines.join( '\n' )
		}

		destructor() {
			for( const kid of this.kids ) kid.kill()
		}

	}

}

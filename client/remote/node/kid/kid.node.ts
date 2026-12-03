namespace $ {

	export class $bog_bazabench_client_remote_node_kid extends $mol_object2 {

		constructor( readonly native: ReturnType< typeof $node.child_process.spawn > ) {
			super()
		}

		alive() {
			return this.native.exitCode === null && this.native.signalCode === null
		}

		destructor() {
			this.native.kill()
		}

	}

}

namespace $ {

	export class $bog_bazabench_client_rest extends $mol_rest_resource {

		@ $mol_mem
		Client() {
			return new $bog_bazabench_client
		}

		_auto() {
			this.Client().auto()
		}

		POST( msg: $mol_rest_message ) {
			const { cmd, land, key, value } = msg.data() as Record< string, string >
			msg.reply({ result: this.Client().command( cmd, land, key, value ) })
		}

	}

}

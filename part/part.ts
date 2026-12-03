namespace $ {

	export class $bog_bazabench_part extends $mol_object {

		base(): $bog_bazabench_client {
			return $mol_fail( new Error( 'Часть без клиента' ) )
		}

		text( command: $bog_bazabench_command, name: string ) {
			return String( command[ name ] )
		}

		num( command: $bog_bazabench_command, name: string ) {
			return Number( command[ name ] )
		}

		auto() {}

		command( command: $bog_bazabench_command, started: number ): unknown {
			return $mol_fail( new Error( `Нет команды ${ command.cmd }` ) )
		}

		check( wait: $bog_bazabench_command ): boolean {
			return $mol_fail( new Error( `Нечего ждать в ${ wait.cmd }` ) )
		}

	}

}

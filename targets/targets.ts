namespace $ {

	export function $bog_bazabench_targets( args: readonly string[] ) {
		return args.filter( arg => arg && !arg.includes( '=' ) ).map( ( arg, index )=> {
			const [ user, ip ] = arg.includes( '@' ) ? arg.split( '@' ) : [ 'root', arg ]
			if( !/^[\w.:-]+$/.test( ip ) ) $mol_fail( new Error( `Не понял сервер «${ arg }», нужно user@ip` ) )
			return { name: `h${ index }`, ip, user }
		} )
	}

}

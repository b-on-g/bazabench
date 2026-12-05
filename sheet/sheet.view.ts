namespace $.$$ {

	function flat( line: object, prefix = '' ): Record< string, string | number | boolean | null > {
		return Object.fromEntries( Object.entries( line ).flatMap( ([ key, value ]) => {
			const name = prefix + key
			if( Array.isArray( value ) ) return [[ name, value.length ]]
			if( value && typeof value === 'object' ) return Object.entries( flat( value, name + '.' ) )
			return [[ name, value as string | number | boolean | null ]]
		} ) )
	}

	export class $bog_bazabench_sheet extends $.$bog_bazabench_sheet {

		heading() {
			const meta = this.meta() as Record< string, unknown >
			return `${ meta.scenario } · ${ meta.version }`
		}

		@ $mol_mem
		lines() {
			return this.$.$mol_fetch.text( this.uri() ).split( '\n' ).filter( Boolean ).map( line => JSON.parse( line ) as Record< string, unknown > )
		}

		@ $mol_mem
		rows() {
			return this.lines()
				.filter( line => line.phase !== 'meta' )
				.map( ({ scenario, client, ... line }) => flat( line ) )
		}

		records() {
			return Object.fromEntries( this.rows().map( ( row, index )=> [ String( index ), row ] ) )
		}

		col_ids() {
			return [ ... new Set([ 'phase', ... this.rows().flatMap( row => Object.keys( row ) ) ]) ]
		}

		info() {
			const meta = this.meta() as Record< string, unknown >
			const machine = ( meta.machine ?? {} ) as Record< string, unknown >
			return {
				'Версия': String( meta.version ?? '' ),
				'Время': String( meta.stamp ?? '' ),
				'Машина': `${ machine.cpu ?? '' }, ${ machine.cores ?? '' } ядер, ${ machine.memory ?? '' } ГБ, ${ machine.platform ?? '' }, node ${ machine.node ?? '' }`,
				'Аргументы': ( ( meta.args ?? [] ) as string[] ).join( ' ' ),
			} as Record< string, string >
		}

		info_rows() {
			return Object.keys( this.info() ).map( key => this.Info_row( key ) )
		}

		info_title( key: string ) {
			return key
		}

		info_value( key: string ) {
			return this.info()[ key ]
		}

	}

}

namespace $ {

	export function $bog_bazabench_plural( count: number, forms: readonly [ string, string, string ] ) {

		const whole = Math.abs( Math.round( count ) )
		const tens = whole % 100
		const ones = whole % 10

		if( Math.round( count ) !== count ) return forms[1]
		if( tens >= 11 && tens <= 14 ) return forms[2]
		if( ones === 1 ) return forms[0]
		if( ones >= 2 && ones <= 4 ) return forms[1]
		return forms[2]

	}

	export function $bog_bazabench_plural_count( count: number, forms: readonly [ string, string, string ] ) {
		return `${ count } ${ $bog_bazabench_plural( count, forms ) }`
	}

}

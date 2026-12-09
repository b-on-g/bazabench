namespace $ {

	export type $bog_bazabench_limit_profile_values = {
		steps: string
		interval: number
		per_land: number
		bytes: number
		bytes_min: number
		photo_every: number
		photo: number
		photo_min: number
		slo: number
	}

	export function $bog_bazabench_limit_profile( name: string ): $bog_bazabench_limit_profile_values {

		if( name === 'chat' ) return {
			steps: '2,20,100,200,400,1000,2000,4000',
			interval: 5000,
			per_land: 2,
			bytes: 500,
			bytes_min: 20,
			photo_every: 10,
			photo: 2 ** 20,
			photo_min: 200 * 1024,
			slo: 300,
		}

		return {
			steps: '10,25,50,100,200,400,800,1600',
			interval: 1000,
			per_land: 50,
			bytes: 0,
			bytes_min: 0,
			photo_every: 0,
			photo: 0,
			photo_min: 0,
			slo: 1000,
		}

	}

}

export class SimulationClock {constructor(public time:number){} advance(seconds=1):number{this.time+=Math.max(0,seconds);return this.time;} reset(time:number):void{this.time=time;}}

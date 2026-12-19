global.window = {}
require('./core.js')
for(const name of ['fit','lengths','trade','rooms']){
  if(require('node:fs').existsSync(__dirname+'/'+name+'.js'))require('./'+name+'.js')
}
const spec = id => window.Curtains.jobs.get(id)
const simulate = (id,values={}) => spec(id).render({...spec(id).defaults,...values})
module.exports = {...window.Curtains,spec,simulate}

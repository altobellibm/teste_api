import 'dotenv/config'
import shell from 'shelljs'

const params = process.argv.slice(2)
const paramMap = {}
for (let i = 0; i < params.length; i++) {
  paramMap[params[i]] = params[++i]
}

function createMigration() {
  const name = paramMap['-n']
  shell.echo(`Criando migration ${name}`)
  if (
    shell.exec(
      `node-pg-migrate create --migration-file-language sql -m "migrations" ${name}`,
    ).code !== 0
  ) {
    shell.echo(`Erro: ocorreu um erro ao criar a migration ${name}!`)
    shell.exit(1)
  }
}

function runMigration(command) {
  const data = {
    user: process.env.PG_USER,
    password: process.env.PG_USER_PASS,
    host: process.env.PG_HOST,
    port: process.env.PG_PORT,
    database: process.env.PG_DB_NAME,
  }

  const dbVariables = JSON.stringify(data)
  shell.echo('Creating migrations setup file with: ', {
    paramMap,
    dbVariables,
  })

  if (shell.exec(`echo ${dbVariables} > migrations.json`).code !== 0) {
    shell.echo('Error: failed to create migration setup file!')
    shell.exit(1)
  }

  if (shell.exec(`node-pg-migrate ${command} -f migrations.json`).code !== 0) {
    shell.echo('Error: failed to run migrations!')
    shell.exit(1)
  }
}

;(function () {
  const action = paramMap['-c']
  shell.echo(`Action: ${action}`)
  switch (action) {
    case 'create':
      shell.echo('Running creation command')
      createMigration()
      break
    case 'up':
      shell.echo('Running up command')
      runMigration('up')
      break
    case 'down':
      shell.echo('Running down command')
      runMigration('down')
      break
    default:
      shell.echo('Invalid command!')
      shell.exit(1)
  }
})()

import { DataSource } from 'typeorm'

import { BadRequestException } from '@nestjs/common'

import { CompanyResponse, CreateBrandRequest } from '@shared/models'

import { CompanyHandler } from '@/infra/contexts/Company/company.handler'

import { Context } from '@/domain'
import { Company } from '@/domain/Company'

import { Faker, Runway, TestingModule, getTestingModule } from '@tests/utils'

type testCase = {
  description: string
  name: string
  logo: string
  concurrent?: boolean
  brands: CreateBrandRequest[]
  expectation?: Partial<CompanyResponse>
  expectedError?: new (...args: any[]) => Error
}

const testCases: testCase[] = [
  {
    description: 'Should create',
    name: 'Company A',
    logo: 'Logo Company A',
    expectation: {
      name: 'Company A',
      systemLogoID: 'Logo Company A',
    },
    brands: [{ value: 'Teste', systemLogo: 'https://logo.com' }],
  },
  {
    description: 'Should throw BadRequest',
    name: 'Company B',
    logo: 'Logo Company B',
    expectedError: BadRequestException,
    brands: [],
  },
]

describe('Company Controller - Create Company', () => {
  jest.setTimeout(35000) // Needed because sometimes the docker needs to pull the image!

  let testingModule: TestingModule
  let dataSource: DataSource
  let runway: Runway
  let companyController: CompanyHandler
  let company: Company

  beforeAll(async () => {
    testingModule = await getTestingModule()
    dataSource = testingModule.get<DataSource>(DataSource)
    companyController = testingModule.get<CompanyHandler>(CompanyHandler)

    runway = new Runway(dataSource)

    company = Faker.company({
      name: 'Company B',
      systemLogoID: 'Logo Company B',
    })
    runway.add('Company', company)
    await runway.save()
  })

  afterAll(async () => {
    await testingModule?.killContainers()
  })

  for (const tc of testCases) {
    it(tc.description, async () => {
      if (tc.expectedError) {
        expect(async () => {
          await companyController.handleCreateCompanyCommand(Context.dummy(), {
            name: tc.name,
            logo: tc.logo,
            hasConcurrent: tc.concurrent,
            brands: tc.brands,
          })
        }).rejects.toThrow(tc.expectedError)
        return
      }
      const response = await companyController.handleCreateCompanyCommand(
        Context.dummy(),
        {
          name: tc.name,
          logo: tc.logo,
          hasConcurrent: tc.concurrent,
          brands: tc.brands,
        },
      )
      expect(response).not.toBeNull()
      expect(response!.name).toEqual(tc.expectation!.name)
      expect(response!.logo).toEqual(tc.expectation!.systemLogoID)
    })
  }
})

import { InvalidImageError, PromisedResult } from '@/domain'
import sharp from 'sharp'

export async function checkImageDimensions(
  base64Input: string,
  requiredWidth: number,
  requiredHeight: number,
): PromisedResult<void> {
  try {
    const base64Data = base64Input.replace(
      /^data:image\/[a-zA-Z+]+;base64,/,
      '',
    )

    const imageBuffer = Buffer.from(base64Data, 'base64')

    const metadata = await sharp(imageBuffer).metadata()

    const isCorrectSize =
      metadata.width === requiredWidth && metadata.height === requiredHeight

    if (!isCorrectSize) {
      return [
        new InvalidImageError(
          `Dimensões incorretas. Esperado: ${requiredWidth}x${requiredHeight}, Encontrado: ${metadata.width}x${metadata.height}`,
        ),
      ]
    }

    return [undefined, undefined]
  } catch {
    return [
      new InvalidImageError(
        `Formato invalido. Por favor, envie a imagem no formato .svg`,
      ),
    ]
  }
}

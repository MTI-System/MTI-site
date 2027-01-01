"use client"

import { EmbeddingCard } from "@/components/materials/FileEmbeddings"
import { TextEmbedding } from "@/components/materials/TextEmbedding"
import type { AboutBlock } from "@/api/ypt/adapters"

export function TournamentAbout({ blocks }: { blocks: AboutBlock[] }) {
  return (
    <div className="flex w-full flex-col gap-4 px-4 py-4">
      {blocks.map((block, i) => {
        if ("href" in block)
          return (
            <a key={i} href={block.href} target="_blank" rel="noopener noreferrer">
              <EmbeddingCard
                title={block.title}
                subtitle={block.host}
                embeddingImageURL="LinkTemplate.svg"
                isExternal
              />
            </a>
          )
        if (block.title) return <TextEmbedding key={i} title={block.title} text={block.text} />
        return (
          <p key={i} className="whitespace-pre-wrap">
            {block.text}
          </p>
        )
      })}
    </div>
  )
}

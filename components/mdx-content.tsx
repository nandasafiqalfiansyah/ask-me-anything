import { JSX } from 'react'
import { highlight } from 'sugar-high'
import { MDXRemote, MDXRemoteProps } from 'next-mdx-remote/rsc'
import ReactMarkdown from 'react-markdown'

import Counter from '@/components/counter'

function Code({ children, ...props }: any) {
  const raw = typeof children === 'string' ? children : String(children ?? '')
  const codeHTML = highlight(raw)
  return <code dangerouslySetInnerHTML={{ __html: codeHTML }} {...props} />
}

const components = {
  code: Code,
  Counter
}

export default async function MDXContent(
  props: JSX.IntrinsicAttributes & MDXRemoteProps
) {
  try {
    return await MDXRemote({
      ...props,
      components: { ...components, ...(props.components || {}) }
    })
  } catch {
    const fallbackSource =
      typeof props.source === 'string' ? props.source : String(props.source ?? '')
    return <ReactMarkdown>{fallbackSource}</ReactMarkdown>
  }
}

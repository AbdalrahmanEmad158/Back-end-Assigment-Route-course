# RootQuery
query { # GraphqlObjectType
  # UserQuery
  user(id: "12345678") {
    id # GraphqlId
    userName # GraphqlString
    email # GraphqlString
    password # GraphqlString
    isVerified # GraphqlBoolean
    age # GraphqlInt or GraphqlFloat
  }

  # ProductQuery
  product(id: "123456") {
    id
    name
    price
    stock
    desc
    mainImage
    subImages # GraphqlList<GraphqlString>
 category {
  id
  name
  logo
  products(count: 5) {
    id
    name
    price
    mainImage
  }
}
review(count: 5) {
    id
    user {
      id
      userName
      profilePicPath
    }
    content
    rate
  }
}
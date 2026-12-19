mutation {
    updateUser(userName:"new userName",email:"a@g.com"){
        id
        userName
        email
    }
    addPost(content:"post one"){
        id
        content
        user{
            id
            userName
        }
    }
    updatePost(id:"123456",content:"new content"){
        id
        content
        user{
            id
            userName
        }
    }
    deletePost(id:"654321"){
        id
    }
}